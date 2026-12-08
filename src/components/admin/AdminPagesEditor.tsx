'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export interface SitePageItem {
    slug: string;
    title: string;
    content: string;
}

const DEFAULT_FAQ: SitePageItem = {
    slug: 'faq',
    title: 'FAQ',
    content: `Q: How to buy a model, kitbash or tutorial?
A: Open the card of the desired product and click on the store button - you will be taken to the purchase page.

Q: Do I need to register on the site to view the catalogue?
A: No, viewing categories, galleries and descriptions is available freely without registration.`,
};

export default function AdminPagesEditor({
                                             initialPages,
                                         }: {
    initialPages: SitePageItem[];
}) {
    const router = useRouter();
    const existingFaq = initialPages.find((p) => p.slug === 'faq');

    const [title, setTitle] = useState(existingFaq?.title || DEFAULT_FAQ.title);
    const [content, setContent] = useState(existingFaq?.content || DEFAULT_FAQ.content);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setStatus(null);

        try {
            const res = await fetch('/api/admin/pages/faq', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, content }),
            });

            const data = await res.json();
            if (!res.ok) {
                setStatus({ type: 'err', text: data.error || 'Save error' });
            } else {
                setStatus({ type: 'ok', text: 'FAQ have been preserved and updated!' });
                router.refresh();
            }
        } catch {
            setStatus({ type: 'err', text: 'Network error' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    Editing FAQ
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                    Separate questions with a blank line. Format: “Q: question” and “A: answer.”
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
                <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                        Section heading
                    </label>
                    <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                        List of questions and answers
                    </label>
                    <textarea
                        required
                        rows={12}
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none leading-relaxed"
                    />
                </div>

                {status && (
                    <div
                        className={`text-sm px-4 py-2.5 rounded-md border ${
                            status.type === 'ok'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-red-500/10 border-red-500/30 text-red-300'
                        }`}
                    >
                        {status.text}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-md bg-[var(--btn-color,#38BDF8)] hover:bg-[var(--btn-color,#38BDF8)] disabled:opacity-50 text-black font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                    {saving ? 'Saving...' : 'Save FAQ'}
                </button>
            </form>
        </section>
    );
}