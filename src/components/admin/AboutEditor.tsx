'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AboutPageData, AboutProjectItem } from '@/components/AboutView';

export default function AboutEditor() {
    const [form, setForm] = useState<AboutPageData>({
        title: 'ABOUT ME',
        bio: '',
        coverUrl: '/images/about-cover.jpg',
        projectsLbl: 'SELECTED PROJECTS',
        portfolioLbl: 'VIEW FULL PORTFOLIO',
        portfolioUrl: 'https://www.artstation.com/',
        projects: [],
    });

    const [newImageUrl, setNewImageUrl] = useState('');
    const [newImageTitle, setNewImageTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        let cancelled = false;

        const fetchInitialData = async () => {
            try {
                const res = await fetch('/api/about', { cache: 'no-store' });
                if (res.ok && !cancelled) {
                    const data: AboutPageData = await res.json();
                    setForm(data);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void fetchInitialData();

        return () => {
            cancelled = true;
        };
    }, []);

    const uploadMultipleFiles = async (files: File[]): Promise<string[]> => {
        if (files.length === 0) return [];
        setUploading(true);
        setStatusMessage(null);
        try {
            const fd = new FormData();
            for (const file of files) {
                fd.append('files', file);
            }
            const res = await fetch('/api/upload', { method: 'POST', body: fd });
            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                setStatusMessage(errData?.error || 'Error loading files.');
                return [];
            }
            const data = await res.json();
            if (Array.isArray(data.urls) && data.urls.length > 0) {
                return data.urls;
            }
            const singleUrl = data.url || data.fileUrl;
            return singleUrl ? [singleUrl] : [];
        } catch {
            setStatusMessage('Network error while uploading files.');
            return [];
        } finally {
            setUploading(false);
        }
    };

    const uploadFile = async (file: File): Promise<string | null> => {
        setUploading(true);
        setStatusMessage(null);
        try {
            const fd = new FormData();
            fd.append('files', file);
            const res = await fetch('/api/upload', { method: 'POST', body: fd });
            if (!res.ok) {
                const errData = await res.json().catch(() => null);
                setStatusMessage(errData?.error || 'File upload error.');
                return null;
            }
            const data = await res.json();
            const uploadedUrl = Array.isArray(data.urls) ? data.urls[0] : data.url || data.fileUrl;
            if (!uploadedUrl) {
                setStatusMessage('The server did not return a link to the uploaded file.');
                return null;
            }
            return uploadedUrl;
        } catch {
            setStatusMessage('Network error while uploading file.');
            return null;
        } finally {
            setUploading(false);
        }
    };

    const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const url = await uploadFile(file);
        if (url) {
            setForm((prev) => ({ ...prev, coverUrl: url }));
        }
        e.target.value = '';
    };

    const handleProjectFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = Array.from(e.target.files ?? []);
        if (selectedFiles.length === 0) return;

        const urls = await uploadMultipleFiles(selectedFiles);
        for (const url of urls) {
            await addProjectToDb(url, newImageTitle);
        }

        setNewImageTitle('');
        e.target.value = '';
        if (urls.length > 0) {
            setStatusMessage(`Images added: ${urls.length}`);
        }
    };

    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setStatusMessage(null);
        try {
            const res = await fetch('/api/about', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: form.title,
                    bio: form.bio,
                    coverUrl: form.coverUrl,
                    projectsLbl: form.projectsLbl,
                    portfolioLbl: form.portfolioLbl,
                    portfolioUrl: form.portfolioUrl,
                }),
            });
            if (res.ok) {
                setStatusMessage('Changes to the "About Me" page have been saved.');
                router.refresh();
            } else {
                setStatusMessage('Failed to save changes.');
            }
        } catch {
            setStatusMessage('Network error while saving changes.');
        } finally {
            setSaving(false);
        }
    };

    const addProjectToDb = async (imageUrl: string, title?: string) => {
        const trimmedUrl = imageUrl.trim();
        if (!trimmedUrl) return;

        const res = await fetch('/api/about/projects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageUrl: trimmedUrl, title: title?.trim() || '' }),
        });

        if (res.ok) {
            const created: AboutProjectItem = await res.json();
            setForm((prev) => ({ ...prev, projects: [...prev.projects, created] }));
            setNewImageUrl('');
            setNewImageTitle('');
            setStatusMessage('The work has been added to the gallery.');
        }
    };

    const handleDeleteProject = async (id: number) => {
        const res = await fetch(`/api/about/projects/${id}`, { method: 'DELETE' });
        if (res.ok) {
            setForm((prev) => ({
                ...prev,
                projects: prev.projects.filter((item) => item.id !== id),
            }));
        }
    };

    const handleMoveProject = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= form.projects.length) return;

        const copy = [...form.projects];
        const temp = copy[index];
        copy[index] = copy[targetIndex];
        copy[targetIndex] = temp;

        const reordered = copy.map((item, idx) => ({ ...item, sortOrder: idx }));
        setForm((prev) => ({ ...prev, projects: reordered }));

        await Promise.all(
            reordered.map((item) =>
                fetch(`/api/about/projects/${item.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sortOrder: item.sortOrder }),
                })
            )
        );
    };

    if (loading) {
        return <div className="p-6 text-sm text-neutral-400">Loading the «About Me» editor...</div>;
    }

    return (
        <div className="space-y-8 max-w-4xl">
            <form
                onSubmit={handleSaveSettings}
                className="rounded-xl bg-[#18181D] border border-neutral-800 p-6 space-y-5"
            >
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h2 className="font-heading text-xl font-bold uppercase tracking-wider text-white">
                            Page editor «About Me»
                        </h2>
                        <p className="text-xs text-neutral-400 mt-1">
                            Description text, cover (COVER), and a link to the portfolio.
                        </p>
                    </div>
                    {uploading && (
                        <span className="text-xs text-neutral-300">Загрузка файла...</span>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Section heading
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
                            Work block heading
                        </label>
                        <input
                            type="text"
                            value={form.projectsLbl}
                            onChange={(e) => setForm((prev) => ({ ...prev, projectsLbl: e.target.value }))}
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                        Description (“About Me”)
                    </label>
                    <textarea
                        rows={7}
                        value={form.bio}
                        onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                        placeholder="Enter text about yourself (separate paragraphs with an empty line)..."
                        className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2.5 text-sm text-white leading-relaxed"
                    />
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                        Фоновое фото (COVER)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            type="text"
                            value={form.coverUrl}
                            onChange={(e) => setForm((prev) => ({ ...prev, coverUrl: e.target.value }))}
                            placeholder="/images/about-cover.jpg"
                            className="flex-1 min-w-[220px] rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                        <label className="px-4 py-2 rounded-lg bg-[#24242C] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold uppercase tracking-wider cursor-pointer">
                            Upload photo
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleCoverUpload}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Portfolio button text
                        </label>
                        <input
                            type="text"
                            value={form.portfolioLbl}
                            onChange={(e) => setForm((prev) => ({ ...prev, portfolioLbl: e.target.value }))}
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Link to portfolio (URL)
                        </label>
                        <input
                            type="url"
                            value={form.portfolioUrl}
                            onChange={(e) => setForm((prev) => ({ ...prev, portfolioUrl: e.target.value }))}
                            placeholder="https://www.artstation.com/..."
                            className="w-full rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-4 pt-2">
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn-primary-custom px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                    >
                        {saving ? 'Saving...' : 'Save text and settings'}
                    </button>

                    {statusMessage && (
                        <span className="text-xs text-neutral-300">{statusMessage}</span>
                    )}
                </div>
            </form>

            <div className="rounded-xl bg-[#18181D] border border-neutral-800 p-6 space-y-5">
                <div>
                    <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-white">
                        Gallery of works for preview (Selected Projects)
                    </h3>
                    <p className="text-xs text-neutral-400 mt-1">
                        Images appear in a scrollable feed and open in full-screen view, where you can swipe left or right to navigate between them.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                        type="text"
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="URL images or upload a file..."
                        className="rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                    />
                    <input
                        type="text"
                        value={newImageTitle}
                        onChange={(e) => setNewImageTitle(e.target.value)}
                        placeholder="Signature (optional)"
                        className="rounded-lg bg-[#111115] border border-neutral-700 px-3.5 py-2 text-sm text-white"
                    />
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => addProjectToDb(newImageUrl, newImageTitle)}
                            className="btn-primary-custom flex-1 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                            + Add URL
                        </button>
                        <label className="px-3 py-2 rounded-lg bg-[#24242C] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold uppercase tracking-wider cursor-pointer flex items-center justify-center">
                            Files
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleProjectFileUpload}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                    {form.projects.map((item, idx) => (
                        <div
                            key={item.id}
                            className="rounded-lg bg-[#121216] border border-neutral-800 overflow-hidden flex flex-col"
                        >
                            <div className="aspect-[16/10] bg-black overflow-hidden">
                                <img
                                    src={item.imageUrl}
                                    alt={item.title || `Work ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="p-3 flex items-center justify-between gap-2">
                                <span className="text-xs text-neutral-300 truncate">
                                    {item.title || `Job #${idx + 1}`}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveProject(idx, -1)}
                                        className="px-2 py-1 rounded bg-[#22222A] text-xs disabled:opacity-30 cursor-pointer"
                                        title="Left"
                                    >
                                        ←
                                    </button>
                                    <button
                                        type="button"
                                        disabled={idx === form.projects.length - 1}
                                        onClick={() => handleMoveProject(idx, 1)}
                                        className="px-2 py-1 rounded bg-[#22222A] text-xs disabled:opacity-30 cursor-pointer"
                                        title="Right"
                                    >
                                        →
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteProject(item.id)}
                                        className="px-2 py-1 rounded bg-red-950/70 hover:bg-red-900 text-red-200 text-xs cursor-pointer"
                                        title="Delete"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}