'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ContactPageData, ContactSocialItem } from '@/components/ContactView';
import SocialTechIcon, { SOCIAL_PLATFORMS } from '@/components/SocialTechIcon';

export default function ContactEditor() {
    const router = useRouter();
    const [form, setForm] = useState<ContactPageData>({
        title: 'CONTACT',
        emailLabel: 'EMAIL',
        email: 'maxmarharit@gmail.com',
        socialLabel: 'SOCIAL MEDIA',
        socials: [],
    });

    const [newPlatform, setNewPlatform] = useState<string>('artstation');
    const [newLabel, setNewLabel] = useState<string>('');
    const [newUrl, setNewUrl] = useState<string>('');
    const [newIconUrl, setNewIconUrl] = useState<string>('');

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editDraft, setEditDraft] = useState<{
        platform: string;
        label: string;
        url: string;
        iconUrl: string;
    }>({
        platform: 'custom',
        label: '',
        url: '',
        iconUrl: '',
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [adding, setAdding] = useState(false);
    const [uploadingNew, setUploadingNew] = useState(false);
    const [uploadingEdit, setUploadingEdit] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const fetchContactData = async () => {
            setLoading(true);
            try {
                const res = await fetch('/api/contact', { cache: 'no-store' });
                if (res.ok && !cancelled) {
                    const data: ContactPageData = await res.json();
                    setForm(data);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void fetchContactData();

        return () => {
            cancelled = true;
        };
    }, []);

    const uploadSocialIconFile = async (file: File): Promise<string | null> => {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/admin/upload-social-icon', {
            method: 'POST',
            body: fd,
        });
        const data = await res.json().catch(() => null);
        if (res.ok && typeof data?.iconUrl === 'string' && data.iconUrl) {
            return data.iconUrl;
        }
        setStatusMessage(data?.error || 'Error loading icon.');
        return null;
    };


    const handleSaveMain = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setStatusMessage(null);
        try {
            const res = await fetch('/api/contact', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: form.title,
                    emailLabel: form.emailLabel,
                    email: form.email,
                    socialLabel: form.socialLabel,
                }),
            });
            if (res.ok) {
                router.refresh();
                setStatusMessage('Contact details have been saved.');
            } else {
                setStatusMessage('Failed to save changes.');
            }
        } finally {
            setSaving(false);
        }
    };

    const handleUploadNewIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingNew(true);
        setStatusMessage(null);
        try {
            const url = await uploadSocialIconFile(file);
            if (url) {
                setNewIconUrl(url);
                setNewPlatform('custom');
                setStatusMessage('Icon uploaded.');
            }
        } finally {
            setUploadingNew(false);
            e.target.value = '';
        }
    };

    const handleUploadEditIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingEdit(true);
        setStatusMessage(null);
        try {
            const url = await uploadSocialIconFile(file);
            if (url) {
                setEditDraft((prev) => ({ ...prev, iconUrl: url, platform: 'custom' }));
                setStatusMessage('New icon uploaded.');
            }
        } finally {
            setUploadingEdit(false);
            e.target.value = '';
        }
    };

    const handleAddSocial = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUrl.trim()) return;
        setAdding(true);
        setStatusMessage(null);

        const cleanIconUrl = newIconUrl.trim();
        const resolvedPlatform = cleanIconUrl ? 'custom' : newPlatform;

        try {
            const res = await fetch('/api/contact/socials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    platform: resolvedPlatform,
                    label: newLabel.trim(),
                    url: newUrl.trim(),
                    iconUrl: cleanIconUrl,
                }),
            });

            if (res.ok) {
                const created: ContactSocialItem = await res.json();
                setForm((prev) => ({ ...prev, socials: [...prev.socials, created] }));
                setNewUrl('');
                setNewLabel('');
                setNewIconUrl('');
                router.refresh();
                setStatusMessage('Social network added.');
            } else {
                const errData = await res.json().catch(() => null);
                setStatusMessage(errData?.error || 'Failed to add social network.');
            }
        } finally {
            setAdding(false);
        }
    };

    const startEditing = (item: ContactSocialItem) => {
        setEditingId(item.id);
        setEditDraft({
            platform: item.platform || 'custom',
            label: item.label || '',
            url: item.url || '',
            iconUrl: item.iconUrl || '',
        });
        setStatusMessage(null);
    };

    const cancelEditing = () => {
        setEditingId(null);
    };

    const handleSaveEdit = async (id: number) => {
        if (!editDraft.url.trim()) return;
        setStatusMessage(null);

        const cleanIconUrl = editDraft.iconUrl.trim();
        const res = await fetch(`/api/contact/socials/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                platform: cleanIconUrl ? 'custom' : editDraft.platform,
                label: editDraft.label.trim(),
                url: editDraft.url.trim(),
                iconUrl: cleanIconUrl,
            }),
        });

        if (res.ok) {
            const updated: ContactSocialItem = await res.json();
            setForm((prev) => ({
                ...prev,
                socials: prev.socials.map((s) => (s.id === id ? { ...s, ...updated } : s)),
            }));
            setEditingId(null);
            router.refresh();
            setStatusMessage('Social network changes have been saved.');
        } else {
            const errData = await res.json().catch(() => null);
            setStatusMessage(errData?.error || 'Failed to update the social network.');
        }
    };

    const handleDeleteSocial = async (id: number) => {
        const res = await fetch(`/api/contact/socials/${id}`, { method: 'DELETE' });
        if (res.ok) {
            setForm((prev) => ({
                ...prev,
                socials: prev.socials.filter((item) => item.id !== id),
            }));
            if (editingId === id) {
                setEditingId(null);
            }
            router.refresh();
        }
    };

    const handleMoveSocial = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= form.socials.length) return;

        const copy = [...form.socials];
        const temp = copy[index];
        copy[index] = copy[targetIndex];
        copy[targetIndex] = temp;

        const reordered = copy.map((item, idx) => ({ ...item, sortOrder: idx }));
        setForm((prev) => ({ ...prev, socials: reordered }));

        await Promise.all(
            reordered.map((item) =>
                fetch(`/api/contact/socials/${item.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sortOrder: item.sortOrder }),
                })
            )
        );
        router.refresh();
    };

    if (loading) {
        return <div className="p-6 text-sm text-neutral-400">Загрузка редактора «Contacts»...</div>;
    }

    return (
        <div className="space-y-8 max-w-4xl">
            <form
                onSubmit={handleSaveMain}
                className="rounded-xl bg-[#18181D] border border-neutral-800 p-6 space-y-5"
            >
                <div>
                    <h2 className="font-heading text-xl font-bold uppercase tracking-wider text-white">
                        Page editor «Contact»
                    </h2>
                    <p className="text-xs text-neutral-400 mt-1">
                        Email and block headings on the contact page.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Page title
                        </label>
                        <input
                            type="text"
                            value={form.title}
                            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Email (changes on the page)
                        </label>
                        <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                            placeholder="maxmarharit@gmail.com"
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Email signature
                        </label>
                        <input
                            type="text"
                            value={form.emailLabel}
                            onChange={(e) => setForm((prev) => ({ ...prev, emailLabel: e.target.value }))}
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Social media section caption
                        </label>
                        <input
                            type="text"
                            value={form.socialLabel}
                            onChange={(e) => setForm((prev) => ({ ...prev, socialLabel: e.target.value }))}
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-4 pt-1">
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn-primary-custom px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                    >
                        {saving ? 'Saving...' : 'Save contacts'}
                    </button>

                    {statusMessage && (
                        <span className="text-xs text-neutral-300">{statusMessage}</span>
                    )}
                </div>
            </form>

            <div className="rounded-xl bg-[#18181D] border border-neutral-800 p-6 space-y-5">
                <div>
                    <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-white">
                        Social Media
                    </h3>
                    <p className="text-xs text-neutral-400 mt-1">
                        Enter the name of the social network, upload an icon image (or select from the list) and add a link.
                    </p>
                </div>

                <form onSubmit={handleAddSocial} className="space-y-4 rounded-lg bg-[#121216] border border-neutral-800 p-4">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="shrink-0">
                            <SocialTechIcon
                                platform={newIconUrl ? 'custom' : newPlatform}
                                iconUrl={newIconUrl || null}
                                size={54}
                            />
                        </div>

                        <div className="flex-1 min-w-[180px]">
                            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                                Name of the social network
                            </label>
                            <input
                                type="text"
                                value={newLabel}
                                onChange={(e) => setNewLabel(e.target.value)}
                                placeholder="For example: ArtStation / Telegram"
                                className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                            />
                        </div>

                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                                URL
                            </label>
                            <input
                                type="url"
                                required
                                value={newUrl}
                                onChange={(e) => setNewUrl(e.target.value)}
                                placeholder="https://..."
                                className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                                Icon preset
                            </label>
                            <select
                                value={newPlatform}
                                onChange={(e) => setNewPlatform(e.target.value)}
                                className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                            >
                                {SOCIAL_PLATFORMS.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1">
                                Icon image (file or path)
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={newIconUrl}
                                    onChange={(e) => setNewIconUrl(e.target.value)}
                                    placeholder="/uploads/... or image URL"
                                    className="flex-1 min-w-0 rounded-lg bg-[#111115] border border-neutral-700 px-3 py-2 text-sm text-white"
                                />
                                <label className="px-3.5 py-2 rounded-lg bg-[#24242C] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0">
                                    {uploadingNew ? '...' : 'Download'}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleUploadNewIcon}
                                        className="hidden"
                                    />
                                </label>
                                {newIconUrl && (
                                    <button
                                        type="button"
                                        onClick={() => setNewIconUrl('')}
                                        className="px-2.5 py-2 rounded-lg bg-[#22222A] hover:bg-neutral-700 text-xs text-neutral-300 cursor-pointer shrink-0"
                                        title="Clear icon"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end pt-1">
                        <button
                            type="submit"
                            disabled={adding || uploadingNew}
                            className="btn-primary-custom px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                        >
                            {adding ? 'Addition...' : '+ Add a social network'}
                        </button>
                    </div>
                </form>

                <div className="space-y-2.5 pt-2">
                    {form.socials.map((item, idx) => {
                        const isEditing = editingId === item.id;

                        if (isEditing) {
                            return (
                                <div
                                    key={item.id}
                                    className="space-y-3 rounded-lg bg-[#121216] border border-neutral-700 p-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <SocialTechIcon
                                            platform={editDraft.iconUrl ? 'custom' : editDraft.platform}
                                            iconUrl={editDraft.iconUrl || null}
                                            size={42}
                                        />
                                        <span className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                                            Editing a social network profile
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] uppercase tracking-wider text-neutral-400 mb-1">
                                                Name
                                            </label>
                                            <input
                                                type="text"
                                                value={editDraft.label}
                                                onChange={(e) =>
                                                    setEditDraft((prev) => ({ ...prev, label: e.target.value }))
                                                }
                                                className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3 py-2 text-sm text-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] uppercase tracking-wider text-neutral-400 mb-1">
                                                URL
                                            </label>
                                            <input
                                                type="url"
                                                required
                                                value={editDraft.url}
                                                onChange={(e) =>
                                                    setEditDraft((prev) => ({ ...prev, url: e.target.value }))
                                                }
                                                className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3 py-2 text-sm text-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            type="text"
                                            value={editDraft.iconUrl}
                                            onChange={(e) =>
                                                setEditDraft((prev) => ({ ...prev, iconUrl: e.target.value }))
                                            }
                                            placeholder="/uploads/... or image URL"
                                            className="flex-1 min-w-[200px] rounded-lg bg-[#111115] border border-neutral-700 px-3 py-2 text-sm text-white"
                                        />
                                        <label className="px-3.5 py-2 rounded-lg bg-[#24242C] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold uppercase tracking-wider cursor-pointer">
                                            {uploadingEdit ? '...' : 'Upload icon'}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleUploadEditIcon}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={cancelEditing}
                                            className="px-3.5 py-1.5 rounded-lg bg-[#22222A] hover:bg-neutral-700 text-xs text-neutral-300 cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            disabled={uploadingEdit}
                                            onClick={() => handleSaveEdit(item.id)}
                                            className="btn-primary-custom px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                                        >
                                            Save
                                        </button>
                                    </div>
                                </div>
                            );
                        }

                        return (
                            <div
                                key={item.id}
                                className="flex items-center justify-between gap-3 rounded-lg bg-[#121216] border border-neutral-800 px-4 py-2.5"
                            >
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <SocialTechIcon
                                        platform={item.platform}
                                        iconUrl={item.iconUrl}
                                        size={42}
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold uppercase tracking-wider text-white">
                                            {item.label || item.platform}
                                        </p>
                                        <p className="text-xs text-neutral-400 truncate">{item.url}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => startEditing(item)}
                                        className="px-2.5 py-1 rounded bg-[#22222A] hover:bg-neutral-700 text-xs text-neutral-200 cursor-pointer"
                                        title="Edit"
                                    >
                                        ✎
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveSocial(idx, -1)}
                                        className="px-2 py-1 rounded bg-[#22222A] text-xs disabled:opacity-30 cursor-pointer"
                                        title="Left"
                                    >
                                        ←
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === form.socials.length - 1}
                                        onClick={() => handleMoveSocial(idx, 1)}
                                        className="px-2 py-1 rounded bg-[#22222A] text-xs disabled:opacity-30 cursor-pointer"
                                        title="Right"
                                    >
                                        →
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteSocial(item.id)}
                                        className="px-2.5 py-1 rounded bg-red-950/70 hover:bg-red-900 text-red-200 text-xs cursor-pointer"
                                        title="Delete"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}