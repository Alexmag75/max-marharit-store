'use client';

import React, { useEffect, useState } from 'react';

export interface CategoryItem {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    coverUrl: string | null;
    order: number;
    isVisible: boolean;
    _count?: { products: number };
}

export default function AdminCategoriesEditor() {
    const [categories, setCategories] = useState<CategoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [savingId, setSavingId] = useState<number | 'new' | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    const [newTitle, setNewTitle] = useState('');
    const [newSlug, setNewSlug] = useState('');
    const [newCoverUrl, setNewCoverUrl] = useState('');
    const [newOrder, setNewOrder] = useState(0);

    const reloadCategories = async () => {
        try {
            const res = await fetch('/api/admin/categories');
            const data = await res.json();
            if (res.ok && Array.isArray(data.categories)) {
                setCategories(data.categories);
            }
        } catch {
            setMsg({ type: 'err', text: 'Failed to update categories' });
        }
    };

    useEffect(() => {
        let cancelled = false;

        async function initCategories() {
            try {
                const res = await fetch('/api/admin/categories');
                const data = await res.json();
                if (!cancelled && res.ok && Array.isArray(data.categories)) {
                    setCategories(data.categories);
                }
            } catch {
                if (!cancelled) {
                    setMsg({ type: 'err', text: 'Failed to load categories' });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        initCategories();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleUploadCover = async (
        e: React.ChangeEvent<HTMLInputElement>,
        onSuccess: (url: string) => void,
        key: string
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingKey(key);
        setMsg(null);
        try {
            const formData = new FormData();
            formData.append('folder', 'category');
            formData.append('files', file);
            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();
            const uploadedUrl = Array.isArray(data.urls) ? data.urls[0] : data.url;
            if (!res.ok || !uploadedUrl) {
                setMsg({ type: 'err', text: data.error || 'Error loading cover image' });
            } else {
                onSuccess(uploadedUrl);
            }
        } catch {
            setMsg({ type: 'err', text: 'Network error while loading cover image' });
        } finally {
            setUploadingKey(null);
            e.target.value = '';
        }
    };

    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingId('new');
        setMsg(null);
        try {
            const res = await fetch('/api/admin/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newTitle,
                    slug: newSlug || undefined,
                    coverUrl: newCoverUrl || null,
                    order: Number(newOrder) || 0,
                    isVisible: true,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setMsg({ type: 'err', text: data.error || 'Error adding category' });
            } else {
                setNewTitle('');
                setNewSlug('');
                setNewCoverUrl('');
                setNewOrder(categories.length + 1);
                setMsg({ type: 'ok', text: 'Category added!' });
                await reloadCategories();
            }
        } catch {
            setMsg({ type: 'err', text: 'Network error while creating a category' });
        } finally {
            setSavingId(null);
        }
    };

    const updateLocalCategory = (id: number, patch: Partial<CategoryItem>) => {
        setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    };

    const handleSaveCategory = async (cat: CategoryItem) => {
        setSavingId(cat.id);
        setMsg(null);
        try {
            const res = await fetch(`/api/admin/categories/${cat.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: cat.title,
                    slug: cat.slug,
                    coverUrl: cat.coverUrl,
                    order: Number(cat.order) || 0,
                    isVisible: cat.isVisible,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setMsg({ type: 'err', text: data.error || 'Error saving category' });
            } else {
                setMsg({ type: 'ok', text: `Category «${cat.title}» saved!` });
                await reloadCategories();
            }
        } catch {
            setMsg({ type: 'err', text: 'Network error while updating category' });
        } finally {
            setSavingId(null);
        }
    };

    const handleDeleteCategory = async (cat: CategoryItem) => {
        const productsCount = cat._count?.products ?? 0;
        if (productsCount > 0) {
            setMsg({
                type: 'err',
                text: `Cannot delete category «${cat.title}»: goods are linked to it — ${productsCount} pcs. First, change the category for these items.`,
            });
            return;
        }

        if (!window.confirm(`Delete category «${cat.title}»?`)) return;

        setDeletingId(cat.id);
        setMsg(null);
        try {
            const res = await fetch(`/api/admin/categories/${cat.id}`, {
                method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok) {
                setMsg({ type: 'err', text: data.error || 'Error deleting category' });
            } else {
                setCategories((prev) => prev.filter((c) => c.id !== cat.id));
                setMsg({ type: 'ok', text: `Category «${cat.title}» deleted.` });
            }
        } catch {
            setMsg({ type: 'err', text: 'Network error while deleting category' });
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <section className="space-y-6">
            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 sm:p-8">
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    Home page categories
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                    Add and edit categories, cover images (with a 975×1350 aspect ratio), and the display order on the homepage.
                </p>

                <form
                    onSubmit={handleCreateCategory}
                    className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end border-t border-neutral-800 pt-6"
                >
                    <div className="md:col-span-3">
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Name*
                        </label>
                        <input
                            type="text"
                            required
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="For example: Addons"
                            className="w-full bg-[#121215] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                        />
                    </div>

                    <div className="md:col-span-3">
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Slug (URL)
                        </label>
                        <input
                            type="text"
                            value={newSlug}
                            onChange={(e) => setNewSlug(e.target.value)}
                            placeholder="addons"
                            className="w-full bg-[#121215] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                        />
                    </div>

                    <div className="md:col-span-4">
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Cover
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={newCoverUrl}
                                onChange={(e) => setNewCoverUrl(e.target.value)}
                                placeholder="/images/P_Addons_2.jpg"
                                className="flex-1 bg-[#121215] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                            />
                            <label className="px-3 py-2 rounded bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold cursor-pointer whitespace-nowrap">
                                {uploadingKey === 'new' ? '...' : 'File'}
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) =>
                                        handleUploadCover(e, (url) => setNewCoverUrl(url), 'new')
                                    }
                                />
                            </label>
                        </div>
                    </div>

                    <div className="md:col-span-2">
                        <button
                            type="submit"
                            disabled={savingId === 'new'}
                            className="w-full py-2.5 px-4 rounded-md btn-primary-custom font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                        >
                            {savingId === 'new' ? '...' : '+ Add'}
                        </button>
                    </div>
                </form>

                {msg && (
                    <div
                        className={`mt-4 text-sm px-4 py-2.5 rounded-md border ${
                            msg.type === 'ok'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-red-500/10 border-red-500/30 text-red-300'
                        }`}
                    >
                        {msg.text}
                    </div>
                )}
            </div>

            {loading ? (
                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 text-sm text-neutral-400">
                    Loading category list...
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {categories.map((cat) => {
                        const productsCount = cat._count?.products ?? 0;

                        return (
                            <div
                                key={cat.id}
                                className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-4 flex gap-4 items-start"
                            >
                                <div className="w-24 aspect-[975/1350] bg-[#121215] border border-neutral-800 rounded overflow-hidden shrink-0">
                                    {cat.coverUrl ? (
                                        <img
                                            src={cat.coverUrl}
                                            alt={cat.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-500 text-center p-1">
                                            975×1350
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 space-y-2.5 min-w-0">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <input
                                            type="text"
                                            value={cat.title}
                                            onChange={(e) =>
                                                updateLocalCategory(cat.id, { title: e.target.value })
                                            }
                                            placeholder="Name"
                                            className="bg-[#121215] border border-neutral-700 rounded px-2.5 py-1.5 text-sm outline-none"
                                        />
                                        <input
                                            type="text"
                                            value={cat.slug}
                                            onChange={(e) =>
                                                updateLocalCategory(cat.id, { slug: e.target.value })
                                            }
                                            placeholder="slug"
                                            className="bg-[#121215] border border-neutral-700 rounded px-2.5 py-1.5 text-sm outline-none"
                                        />
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                        <input
                                            type="text"
                                            value={cat.coverUrl || ''}
                                            onChange={(e) =>
                                                updateLocalCategory(cat.id, {
                                                    coverUrl: e.target.value,
                                                })
                                            }
                                            placeholder="/images/P_Models_2.jpg"
                                            className="flex-1 min-w-0 bg-[#121215] border border-neutral-700 rounded px-2.5 py-1.5 text-xs outline-none"
                                        />
                                        {cat.coverUrl && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateLocalCategory(cat.id, { coverUrl: null })
                                                }
                                                title="Clear the cover"
                                                className="px-2 py-1.5 rounded bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs text-neutral-400 hover:text-white cursor-pointer shrink-0"
                                            >
                                                ✕
                                            </button>
                                        )}
                                        <label className="px-2.5 py-1.5 rounded bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs cursor-pointer shrink-0">
                                            {uploadingKey === String(cat.id) ? '...' : 'Download'}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) =>
                                                    handleUploadCover(
                                                        e,
                                                        (url) =>
                                                            updateLocalCategory(cat.id, {
                                                                coverUrl: url,
                                                            }),
                                                        String(cat.id)
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                                            <label className="flex items-center gap-1">
                                                <span>Order:</span>
                                                <input
                                                    type="number"
                                                    value={cat.order}
                                                    onChange={(e) =>
                                                        updateLocalCategory(cat.id, {
                                                            order: Number(e.target.value),
                                                        })
                                                    }
                                                    className="w-14 bg-[#121215] border border-neutral-700 rounded px-1.5 py-0.5 text-white"
                                                />
                                            </label>

                                            <label className="flex items-center gap-1.5 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={cat.isVisible}
                                                    onChange={(e) =>
                                                        updateLocalCategory(cat.id, {
                                                            isVisible: e.target.checked,
                                                        })
                                                    }
                                                />
                                                <span>On the main page</span>
                                            </label>

                                            <span className="text-neutral-500">
                                                Products: {productsCount}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleSaveCategory(cat)}
                                                disabled={savingId === cat.id}
                                                className="px-3 py-1.5 rounded btn-primary-custom text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                                            >
                                                {savingId === cat.id ? '...' : 'Save'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCategory(cat)}
                                                disabled={deletingId === cat.id || productsCount > 0}
                                                title={
                                                    productsCount > 0
                                                        ? 'First, move or delete the items in this category.'
                                                        : 'Delete category'
                                                }
                                                className="px-2.5 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 disabled:opacity-40 disabled:pointer-events-none text-red-400 border border-red-500/30 text-xs font-semibold cursor-pointer"
                                            >
                                                {deletingId === cat.id ? '...' : 'Delete'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}