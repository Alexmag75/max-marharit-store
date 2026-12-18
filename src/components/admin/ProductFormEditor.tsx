'use client';

import React, { useEffect, useState } from 'react';
import ProductFormatsSoftwareField, {
    DEFAULT_FORMAT_PRESETS,
} from '@/components/admin/ProductFormatsSoftwareField';
import RichDescriptionEditor from '@/components/admin/RichDescriptionEditor';
import { AdminCategory, AdminProduct, AdminStoreLink } from '@/components/admin/AdminDashboard';

export interface StoreLinkDraft {
    storeName: string;
    licenseType: string;
    buttonLabel: string;
    url: string;
}

interface ProductFormEditorProps {
    categories: AdminCategory[];
    editingProduct: AdminProduct | null;
    onCancelEdit: () => void;
    onSaved: (savedProduct: AdminProduct, isEdit: boolean) => void;
}

const GALLERY_BATCH_SIZE = 5;
function parseProductFormats(product: AdminProduct): string[] {
    if (product.formats) {
        try {
            const parsed = JSON.parse(product.formats);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed.map((x) => String(x).trim()).filter(Boolean);
            }
        } catch {
        }
    }
    if (product.fileFormat) {
        return product.fileFormat
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }
    return [];
}

function mapStoreLinksToDrafts(links: AdminStoreLink[]): StoreLinkDraft[] {
    if (!links || links.length === 0) {
        return [{ storeName: '', licenseType: '', buttonLabel: '', url: '' }];
    }
    return links.map((l) => ({
        storeName: l.storeName,
        licenseType: l.licenseType || '',
        buttonLabel: l.buttonLabel || '',
        url: l.url,
    }));
}

function ProductFormEditorInner({
                                    categories,
                                    editingProduct,
                                    onCancelEdit,
                                    onSaved,
                                }: ProductFormEditorProps) {
    const initialParsedFmts = editingProduct ? parseProductFormats(editingProduct) : [];
    const initialCover = editingProduct
        ? editingProduct.coverImage ||
        editingProduct.images.find((i) => i.isCover)?.url ||
        editingProduct.images[0]?.url ||
        ''
        : '';
    const initialGallery = editingProduct
        ? editingProduct.images
            .map((img) => img.url)
            .filter((url) => Boolean(url) && url !== initialCover)
        : [];

    const [title, setTitle] = useState(editingProduct?.title ?? '');
    const [price, setPrice] = useState(editingProduct?.price ?? '');
    const [description, setDescription] = useState(editingProduct?.description ?? '');
    const [tagsInput, setTagsInput] = useState(editingProduct?.tags || '');
    const [categoryId, setCategoryId] = useState<number>(
        editingProduct?.categoryId ?? (categories[0]?.id || 1)
    );

    const [availableFormats, setAvailableFormats] = useState<string[]>(() =>
        Array.from(new Set([...DEFAULT_FORMAT_PRESETS, ...initialParsedFmts]))
    );
    const [selectedFormats, setSelectedFormats] = useState<string[]>(initialParsedFmts);
    const [customFormatInput, setCustomFormatInput] = useState('');
    const [addingFormat, setAddingFormat] = useState(false);

    const [softwareVersion, setSoftwareVersion] = useState(
        editingProduct?.softwareVersion || ''
    );

    const [assetCategories, setAssetCategories] = useState<{ id: number; name: string }[]>([]);
    const [assetCategoryId, setAssetCategoryId] = useState<string>(
        editingProduct?.assetCategoryId ? String(editingProduct.assetCategoryId) : ''
    );
    const [coverImage, setCoverImage] = useState<string>(initialCover);
    const [imageUrls, setImageUrls] = useState<string[]>(initialGallery);
    const [uploadingCover, setUploadingCover] = useState(false);
    const [uploadingGallery, setUploadingGallery] = useState(false);
    const [uploadProgressText, setUploadProgressText] = useState<string>('');
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    const [storeLinks, setStoreLinks] = useState<StoreLinkDraft[]>(
        editingProduct
            ? mapStoreLinksToDrafts(editingProduct.storeLinks)
            : [{ storeName: '', licenseType: '', buttonLabel: '', url: '' }]
    );

    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        let cancelled = false;
        async function loadFormats() {
            try {
                const res = await fetch('/api/admin/formats');
                const data = await res.json();
                if (!cancelled && res.ok && Array.isArray(data.formats)) {
                    const dbNames: string[] = data.formats
                        .map((f: { name?: string }) => (typeof f.name === 'string' ? f.name.trim() : ''))
                        .filter(Boolean);
                    setAvailableFormats((prev) => Array.from(new Set([...prev, ...dbNames])));
                }
            } catch {
            }
        }
        loadFormats();
        return () => {
            cancelled = true;
        };
    }, []);

    const toggleFormat = (fmt: string) => {
        setSelectedFormats((prev) =>
            prev.includes(fmt) ? prev.filter((item) => item !== fmt) : [...prev, fmt]
        );
    };

    useEffect(() => {
        let cancelled = false;
        async function loadFormatsAndAssetCategories() {
            try {
                const [fmtRes, acRes] = await Promise.all([
                    fetch('/api/admin/formats'),
                    fetch('/api/admin/asset-categories'),
                ]);

                const fmtData = await fmtRes.json().catch(() => ({}));
                if (!cancelled && fmtRes.ok && Array.isArray(fmtData.formats)) {
                    const dbNames: string[] = fmtData.formats
                        .map((f: { name?: string }) =>
                            typeof f.name === 'string' ? f.name.trim() : ''
                        )
                        .filter(Boolean);
                    setAvailableFormats((prev) => Array.from(new Set([...prev, ...dbNames])));
                }

                const acData = await acRes.json().catch(() => ({}));
                if (!cancelled && acRes.ok && Array.isArray(acData.assetCategories)) {
                    setAssetCategories(
                        acData.assetCategories
                            .filter((x: { id?: number; name?: string }) => x && typeof x.id === 'number' && typeof x.name === 'string')
                            .map((x: { id: number; name: string }) => ({ id: x.id, name: x.name.trim() }))
                    );
                }
            } catch {
            }
        }
        loadFormatsAndAssetCategories();
        return () => {
            cancelled = true;
        };
    }, []);
    const handleAddCustomFormat = async () => {
        const clean = customFormatInput.trim();
        if (!clean) return;
        setAddingFormat(true);
        setMessage(null);
        try {
            const res = await fetch('/api/admin/formats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: clean }),
            });
            const data = await res.json();
            const savedName: string = data?.format?.name?.trim() || clean;
            if (!res.ok) {
                setMessage({ type: 'err', text: data.error || 'Failed to add format' });
            } else {
                setAvailableFormats((prev) =>
                    prev.includes(savedName) ? prev : [...prev, savedName]
                );
                setSelectedFormats((prev) =>
                    prev.includes(savedName) ? prev : [...prev, savedName]
                );
                setCustomFormatInput('');
            }
        } catch {
            setMessage({ type: 'err', text: 'Network error when adding a format' });
        } finally {
            setAddingFormat(false);
        }
    };

    const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingCover(true);
        setMessage(null);
        try {
            const formData = new FormData();
            formData.append('files', file);
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await res.json();
            const uploadedUrl = Array.isArray(data.urls) ? data.urls[0] : data.url;
            if (!res.ok || !uploadedUrl) {
                setMessage({ type: 'err', text: data.error || 'Error loading cover image' });
            } else {
                setCoverImage(uploadedUrl);
                setImageUrls((prev) => prev.filter((u) => u !== uploadedUrl));
            }
        } catch {
            setMessage({ type: 'err', text: 'Network error while loading cover image' });
        } finally {
            setUploadingCover(false);
            e.target.value = '';
        }
    };

    const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const fileList = Array.from(files);
        setUploadingGallery(true);
        setMessage(null);
        const uploadedAll: string[] = [];
        try {
            for (let i = 0; i < fileList.length; i += GALLERY_BATCH_SIZE) {
                const batch = fileList.slice(i, i + GALLERY_BATCH_SIZE);
                setUploadProgressText(
                    `Uploaded ${Math.min(i + batch.length, fileList.length)} from ${fileList.length}...`
                );
                const formData = new FormData();
                batch.forEach((file) => {
                    formData.append('files', file);
                });
                const res = await fetch('/api/upload', {
                    method: 'POST',
                    body: formData,
                });
                const data = await res.json();
                if (!res.ok) {
                    setMessage({
                        type: 'err',
                        text: data.error || `Error uploading file at step ${i + 1}`,
                    });
                    break;
                }
                if (Array.isArray(data.urls) && data.urls.length > 0) {
                    uploadedAll.push(...data.urls);
                }
            }
            if (uploadedAll.length > 0) {
                setImageUrls((prev) => {
                    const filteredNew = uploadedAll.filter((url) => url !== coverImage);
                    return [...prev, ...filteredNew];
                });
            }
        } catch {
            setMessage({ type: 'err', text: 'Network error while uploading photo' });
        } finally {
            setUploadingGallery(false);
            setUploadProgressText('');
            e.target.value = '';
        }
    };

    const moveGalleryImage = (fromIndex: number, toIndex: number) => {
        if (
            fromIndex === toIndex ||
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= imageUrls.length ||
            toIndex >= imageUrls.length
        ) {
            return;
        }
        setImageUrls((prev) => {
            const copy = [...prev];
            const [moved] = copy.splice(fromIndex, 1);
            copy.splice(toIndex, 0, moved);
            return copy;
        });
    };

    const removeImage = (index: number) => {
        setImageUrls((prev) => prev.filter((_, idx) => idx !== index));
    };

    const addStoreLink = () => {
        setStoreLinks((prev) => [
            ...prev,
            { storeName: '', licenseType: '', buttonLabel: '', url: '' },
        ]);
    };

    const removeStoreLink = (index: number) => {
        setStoreLinks((prev) => {
            const next = prev.filter((_, idx) => idx !== index);
            return next.length > 0
                ? next
                : [{ storeName: '', licenseType: '', buttonLabel: '', url: '' }];
        });
    };

    const updateStoreLink = (index: number, field: keyof StoreLinkDraft, value: string) => {
        setStoreLinks((prev) =>
            prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        if (!description.trim()) {
            setMessage({ type: 'err', text: 'Fill in the product description' });
            setSaving(false);
            return;
        }

        const cleanCover = coverImage || null;
        const cleanGallery = imageUrls.filter((u) => u && u !== cleanCover);
        const matchedPrimary = assetCategories.find(
            (ac) => ac.name.toLowerCase() === (selectedAssetCategories[0] ?? '').toLowerCase()
        );

        const payload = {
            title,
            price,
            description,
            tags: tagsInput,
            categoryId: Number(categoryId),
            assetCategoryId: assetCategoryId ? Number(assetCategoryId) : null,
            assetCategories: selectedAssetCategories,
            coverImage: cleanCover,
            formats: selectedFormats,
            fileFormat: selectedFormats.join(', '),
            softwareVersion: softwareVersion.trim() || null,
            images: cleanGallery,
            storeLinks,
        };

        try {
            const isEdit = Boolean(editingProduct);
            const url = editingProduct
                ? `/api/admin/products/${editingProduct.id}`
                : '/api/admin/products';
            const method = editingProduct ? 'PATCH' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (!res.ok) {
                setMessage({ type: 'err', text: data.error || 'Save error' });
                setSaving(false);
                return;
            }

            setMessage({
                type: 'ok',
                text: isEdit ? 'Product updated!' : 'Item successfully added!',
            });
            onSaved(data.product, isEdit);
        } catch {
            setMessage({ type: 'err', text: 'Network error while saving' });
        } finally {
            setSaving(false);
        }
    };

    const isBusy = saving || uploadingCover || uploadingGallery;



    function parseAssetCategoriesValue(raw: unknown, fallbackName?: string | null): string[] {
        const result: string[] = [];
        const pushItem = (v: unknown) => {
            if (typeof v !== 'string') return;
            const clean = v.trim();
            if (clean && !result.some((x) => x.toLowerCase() === clean.toLowerCase())) {
                result.push(clean);
            }
        };

        if (Array.isArray(raw)) {
            raw.forEach(pushItem);
        } else if (typeof raw === 'string' && raw.trim()) {
            if (raw.trim().startsWith('[')) {
                try {
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) parsed.forEach(pushItem);
                } catch {
                    raw.split(',').forEach(pushItem);
                }
            } else {
                raw.split(',').forEach(pushItem);
            }
        }

        if (fallbackName) pushItem(fallbackName);
        return result;
    }

    const [selectedAssetCategories, setSelectedAssetCategories] = useState<string[]>(() =>
        parseAssetCategoriesValue(
            editingProduct?.assetCategories,
            editingProduct?.assetCategory?.name
        )
    );

    const toggleAssetCategory = (name: string) => {
        setSelectedAssetCategories((prev) =>
            prev.some((x) => x.toLowerCase() === name.toLowerCase())
                ? prev.filter((x) => x.toLowerCase() !== name.toLowerCase())
                : [...prev, name]
        );
    };
    return (
        <section className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    {editingProduct
                        ? `Editing a product #${editingProduct.id}`
                        : 'Add a new product'}
                </h1>
                {editingProduct && (
                    <button
                        type="button"
                        onClick={onCancelEdit}
                        className="text-xs text-neutral-400 hover:text-white underline cursor-pointer"
                    >
                        Cancel editing
                    </button>
                )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Category *
                        </label>
                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(Number(e.target.value))}
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none"
                        >
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.title}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Product name *
                        </label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="For example: Industrial Mech Kitbash"
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Price *
                        </label>
                        <input
                            type="text"
                            required
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="For example: $29 or $10 - $35"
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                        Hidden tags for search, separated by commas
                    </label>
                    <input
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        placeholder="For example: sci-fi, mech, hard surface, robot"
                        className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none"
                    />
                </div>

                <div className="space-y-2.5">
                    <ProductFormatsSoftwareField
                        availableFormats={availableFormats}
                        selectedFormats={selectedFormats}
                        onToggleFormat={toggleFormat}
                        customFormatInput={customFormatInput}
                        onChangeCustomFormatInput={setCustomFormatInput}
                        onAddCustomFormat={handleAddCustomFormat}
                        addingFormat={addingFormat}
                        softwareVersion={softwareVersion}
                        onChangeSoftwareVersion={setSoftwareVersion}
                    />
                </div>
                <div className="pt-4 border-t border-neutral-800 space-y-3">
                    <div className="text-xs uppercase tracking-wider text-neutral-300 font-semibold">
                        Asset Categories ({selectedAssetCategories.length} выбрано)
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {assetCategories.map((ac) => {
                            const active = selectedAssetCategories.some(
                                (x) => x.toLowerCase() === ac.name.toLowerCase()
                            );
                            return (
                                <button
                                    key={ac.id}
                                    type="button"
                                    onClick={() => toggleAssetCategory(ac.name)}
                                    className={`px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer transition-colors ${
                                        active
                                            ? 'bg-[var(--btn-color,#38BDF8)] text-[var(--btn-text-color,#FFFFFF)] border-transparent'
                                            : 'bg-[#121215] text-neutral-300 border-neutral-700 hover:border-neutral-500'
                                    }`}
                                >
                                    {ac.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <RichDescriptionEditor
                    value={description}
                    onChange={setDescription}
                />

                <div className="bg-[#121215] border border-neutral-800 rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <label className="block text-xs uppercase tracking-wider text-[var(--btn-color,#38BDF8)] font-bold">
                                Product cover (catalog listing)
                            </label>
                        </div>
                        <div className="flex items-center gap-2">
                            {coverImage && (
                                <button
                                    type="button"
                                    onClick={() => setCoverImage('')}
                                    className="px-3 py-2 rounded-md border border-neutral-700 hover:border-neutral-500 text-xs text-neutral-300 cursor-pointer"
                                >
                                    Put away
                                </button>
                            )}
                            <label
                                style={{
                                    backgroundColor: 'var(--btn-color, #38BDF8)',
                                    color: 'var(--btn-text-color, #FFFFFF)',
                                }}
                                className="px-4 py-2 rounded-md hover:brightness-110 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                            >
                                {uploadingCover ? 'Loading...' : 'Upload cover'}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleCoverUpload}
                                    disabled={uploadingCover}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>

                    {coverImage && (
                        <div className="flex items-center gap-4 pt-1">
                            <div className="w-28 aspect-[4/3] rounded-md overflow-hidden border border-[var(--btn-color,#38BDF8)]/60 bg-[#1A1A1E] shrink-0">
                                <img
                                    src={coverImage}
                                    alt="Обложка товара"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <span className="text-xs text-neutral-400 break-all">
                                {coverImage}
                            </span>
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                            style={{
                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                color: 'var(--btn-text-color, #FFFFFF)',
                            }}
                            className="px-4 py-2 rounded-md hover:brightness-110 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                        >
                            {uploadingGallery
                                ? uploadProgressText || 'Loading...'
                                : '+Upload a photo to the gallery'}
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleGalleryUpload}
                                disabled={uploadingGallery}
                                className="hidden"
                            />
                        </label>
                    </div>

                    {imageUrls.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-3 pt-2">
                            {imageUrls.map((url, idx) => {
                                const isDragged = draggedIndex === idx;
                                return (
                                    <div
                                        key={`${url}-${idx}`}
                                        draggable
                                        onDragStart={() => setDraggedIndex(idx)}
                                        onDragOver={(e) => e.preventDefault()}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            if (draggedIndex !== null && draggedIndex !== idx) {
                                                moveGalleryImage(draggedIndex, idx);
                                            }
                                            setDraggedIndex(null);
                                        }}
                                        onDragEnd={() => setDraggedIndex(null)}
                                        className={`bg-[#121215] border rounded-md overflow-hidden flex flex-col cursor-grab active:cursor-grabbing transition-all ${
                                            isDragged
                                                ? 'border-[var(--btn-color,#38BDF8)] opacity-70 scale-[0.98]'
                                                : 'border-neutral-800 hover:border-neutral-600'
                                        }`}
                                    >
                                        <div className="relative aspect-[4/3] bg-[#0D0D0F]">
                                            <img
                                                src={url}
                                                alt={`Preview ${idx + 1}`}
                                                className="w-full h-full object-cover pointer-events-none"
                                            />
                                            <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                                                #{idx + 1}
                                            </span>
                                        </div>
                                        <div className="p-2 flex items-center justify-between gap-1 bg-[#16161A] border-t border-neutral-800">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => moveGalleryImage(idx, idx - 1)}
                                                    disabled={idx === 0}
                                                    title="Move to the left"
                                                    className="px-2 py-1 rounded bg-[#242429] hover:bg-neutral-700 disabled:opacity-30 text-xs font-bold cursor-pointer"
                                                >
                                                    ←
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => moveGalleryImage(idx, idx + 1)}
                                                    disabled={idx === imageUrls.length - 1}
                                                    title="Move to the right"
                                                    className="px-2 py-1 rounded bg-[#242429] hover:bg-neutral-700 disabled:opacity-30 text-xs font-bold cursor-pointer"
                                                >
                                                    →
                                                </button>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeImage(idx)}
                                                className="text-[11px] text-red-400 hover:underline cursor-pointer"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <label className="block text-xs uppercase tracking-wider text-neutral-400">
                            Buttons for purchasing from stores ({storeLinks.length})
                        </label>
                        <button
                            type="button"
                            onClick={addStoreLink}
                            style={{
                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                color: 'var(--btn-text-color, #FFFFFF)',
                            }}
                            className="px-3 py-1.5 rounded hover:brightness-110 text-xs font-semibold transition-all cursor-pointer"
                        >
                            + Add a store button
                        </button>
                    </div>

                    <div className="space-y-2.5">
                        {storeLinks.map((link, idx) => (
                            <div
                                key={idx}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#121215] border border-neutral-800/80 rounded-lg p-3"
                            >
                                <input
                                    type="text"
                                    value={link.storeName}
                                    onChange={(e) =>
                                        updateStoreLink(idx, 'storeName', e.target.value)
                                    }
                                    placeholder="Магазин (ArtStation, Gumroad...)"
                                    className="sm:col-span-3 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm outline-none"
                                />
                                <input
                                    type="text"
                                    value={link.licenseType}
                                    onChange={(e) =>
                                        updateStoreLink(idx, 'licenseType', e.target.value)
                                    }
                                    placeholder="License type (Commercial, Indie...)"
                                    className="sm:col-span-3 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm outline-none"
                                />
                                <input
                                    type="url"
                                    value={link.url}
                                    onChange={(e) =>
                                        updateStoreLink(idx, 'url', e.target.value)
                                    }
                                    placeholder="https://..."
                                    className="sm:col-span-5 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm outline-none"
                                />
                                <div className="sm:col-span-1 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={() => removeStoreLink(idx)}
                                        style={{
                                            backgroundColor: 'var(--btn-color, #38BDF8)',
                                            color: 'var(--btn-text-color, #FFFFFF)',
                                        }}
                                        className="text-xs font-bold px-2.5 py-1.5 rounded hover:brightness-110 transition-all cursor-pointer"
                                        title="Remove the store button"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {message && (
                    <div
                        className={`text-sm px-4 py-2.5 rounded-md border ${
                            message.type === 'ok'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-red-500/10 border-red-500/30 text-red-300'
                        }`}
                    >
                        {message.text}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={isBusy}
                    style={{
                        backgroundColor: 'var(--btn-color, #38BDF8)',
                        color: 'var(--btn-text-color, #FFFFFF)',
                    }}
                    className="px-7 py-3 rounded-md hover:brightness-110 disabled:opacity-50 font-bold text-sm uppercase tracking-wider transition-all cursor-pointer"
                >
                    {saving
                        ? 'Saving...'
                        : editingProduct
                            ? 'Save changes'
                            : 'Create product'}
                </button>
            </form>
        </section>
    );
}

export default function ProductFormEditor(props: ProductFormEditorProps) {
    const formKey = props.editingProduct ? `edit-${props.editingProduct.id}` : 'new';
    return <ProductFormEditorInner key={formKey} {...props} />;
}