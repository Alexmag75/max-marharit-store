'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export interface SiteSettingsData {
    buttonColor: string;
    buttonTextColor: string;
    accentColor: string;
    headingFont: string;
    largeTextFont: string;
    navFont: string;
    bodyFont: string;
}

const FONT_OPTIONS = [
    'Oswald Bold',
    'Teko Bold',
    'Montserrat Bold',
    'Montserrat SemiBold',
    'Montserrat Medium',
    'Montserrat Regular',
    'Inter Medium',
    'Inter Regular',
];

function applyThemeVariables(settings: SiteSettingsData) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--btn-color', settings.buttonColor);
    root.style.setProperty('--btn-text-color', settings.buttonTextColor);
    root.style.setProperty('--accent-color', settings.accentColor);
}

export default function AdminDesignEditor() {
    const router = useRouter();
    const [form, setForm] = useState<SiteSettingsData>({
        buttonColor: '#3B9EE8',
        buttonTextColor: '#FFFFFF',
        accentColor: '#38BDF8',
        headingFont: 'Oswald Bold',
        largeTextFont: 'Montserrat SemiBold',
        navFont: 'Montserrat Medium',
        bodyFont: 'Montserrat Regular',
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        let active = true;
        fetch('/api/admin/settings', { cache: 'no-store' })
            .then((r) => r.json())
            .then((data) => {
                if (active && data.settings) {
                    const nextForm: SiteSettingsData = {
                        buttonColor: data.settings.buttonColor || '#3B9EE8',
                        buttonTextColor: data.settings.buttonTextColor || '#FFFFFF',
                        accentColor: data.settings.accentColor || '#38BDF8',
                        headingFont: data.settings.headingFont || 'Oswald Bold',
                        largeTextFont: data.settings.largeTextFont || 'Montserrat SemiBold',
                        navFont: data.settings.navFont || 'Montserrat Medium',
                        bodyFont: data.settings.bodyFont || 'Montserrat Regular',
                    };
                    setForm(nextForm);
                    applyThemeVariables(nextForm);
                }
            })
            .catch(() => {
                if (active) setMsg({ type: 'err', text: 'Failed to load design settings' });
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMsg(null);
        try {
            const res = await fetch('/api/admin/settings', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) {
                setMsg({ type: 'err', text: data.error || 'Save error' });
            } else {
                const saved: SiteSettingsData = data.settings
                    ? {
                        buttonColor: data.settings.buttonColor || form.buttonColor,
                        buttonTextColor: data.settings.buttonTextColor || form.buttonTextColor,
                        accentColor: data.settings.accentColor || form.accentColor,
                        headingFont: data.settings.headingFont || form.headingFont,
                        largeTextFont: data.settings.largeTextFont || form.largeTextFont,
                        navFont: data.settings.navFont || form.navFont,
                        bodyFont: data.settings.bodyFont || form.bodyFont,
                    }
                    : form;

                setForm(saved);
                applyThemeVariables(saved);
                router.refresh();
                setMsg({ type: 'ok', text: 'Font and button settings have been saved and applied!' });
            }
        } catch {
            setMsg({ type: 'err', text: 'Network error while saving' });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 text-sm text-neutral-400">Загрузка настроек...</div>;
    }

    return (
        <section className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold uppercase tracking-wider">Design: fonts and button colorк</h1>
                <p className="text-xs text-neutral-400 mt-1">
                    The changes apply globally to the site’s buttons, accents, and typography.
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 bg-[#121215] border border-neutral-800 rounded-lg p-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2">
                            Button color
                        </label>
                        <div className="flex items-center gap-3">
                            <input
                                type="color"
                                value={form.buttonColor}
                                onChange={(e) => setForm((p) => ({ ...p, buttonColor: e.target.value }))}
                                className="h-10 w-14 bg-transparent border border-neutral-700 rounded cursor-pointer"
                            />
                            <input
                                type="text"
                                value={form.buttonColor}
                                onChange={(e) => setForm((p) => ({ ...p, buttonColor: e.target.value }))}
                                className="flex-1 bg-[#1A1A1E] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2">
                            Text color on buttons
                        </label>
                        <div className="flex items-center gap-3">
                            <input
                                type="color"
                                value={form.buttonTextColor}
                                onChange={(e) => setForm((p) => ({ ...p, buttonTextColor: e.target.value }))}
                                className="h-10 w-14 bg-transparent border border-neutral-700 rounded cursor-pointer"
                            />
                            <input
                                type="text"
                                value={form.buttonTextColor}
                                onChange={(e) => setForm((p) => ({ ...p, buttonTextColor: e.target.value }))}
                                className="flex-1 bg-[#1A1A1E] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-2">
                            Background color
                        </label>
                        <div className="flex items-center gap-3">
                            <input
                                type="color"
                                value={form.accentColor}
                                onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                                className="h-10 w-14 bg-transparent border border-neutral-700 rounded cursor-pointer"
                            />
                            <input
                                type="text"
                                value={form.accentColor}
                                onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                                className="flex-1 bg-[#1A1A1E] border border-neutral-700 rounded-md px-3 py-2 text-sm outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-[#121215] border border-neutral-800 rounded-lg p-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Headings (similar to Agency FB Bold)
                        </label>
                        <select
                            value={form.headingFont}
                            onChange={(e) => setForm((p) => ({ ...p, headingFont: e.target.value }))}
                            className="w-full bg-[#1A1A1E] border border-neutral-700 rounded-md px-3.5 py-2.5 text-sm outline-none"
                        >
                            {FONT_OPTIONS.map((f) => (
                                <option key={f} value={f}>{f}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Large text (Montserrat SemiBold)
                        </label>
                        <select
                            value={form.largeTextFont}
                            onChange={(e) => setForm((p) => ({ ...p, largeTextFont: e.target.value }))}
                            className="w-full bg-[#1A1A1E] border border-neutral-700 rounded-md px-3.5 py-2.5 text-sm outline-none"
                        >
                            {FONT_OPTIONS.map((f) => (
                                <option key={f} value={f}>{f}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Navigation and labels (Montserrat Medium)
                        </label>
                        <select
                            value={form.navFont}
                            onChange={(e) => setForm((p) => ({ ...p, navFont: e.target.value }))}
                            className="w-full bg-[#1A1A1E] border border-neutral-700 rounded-md px-3.5 py-2.5 text-sm outline-none"
                        >
                            {FONT_OPTIONS.map((f) => (
                                <option key={f} value={f}>{f}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Main text (Montserrat Regular)
                        </label>
                        <select
                            value={form.bodyFont}
                            onChange={(e) => setForm((p) => ({ ...p, bodyFont: e.target.value }))}
                            className="w-full bg-[#1A1A1E] border border-neutral-700 rounded-md px-3.5 py-2.5 text-sm outline-none"
                        >
                            {FONT_OPTIONS.map((f) => (
                                <option key={f} value={f}>{f}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="bg-[#121215] border border-neutral-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="text-xs uppercase tracking-wider text-neutral-400">Button preview</div>
                        <div className="text-xs text-neutral-500 mt-0.5">
                            Fonts: {form.headingFont} / {form.bodyFont}
                        </div>
                    </div>
                    <button
                        type="button"
                        style={{ backgroundColor: form.buttonColor, color: form.buttonTextColor }}
                        className="px-6 py-2.5 rounded-md text-xs font-bold uppercase tracking-wider"
                    >
                        Add to Cart / View
                    </button>
                </div>

                {msg && (
                    <div
                        className={`text-sm px-4 py-2.5 rounded-md border ${
                            msg.type === 'ok'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-red-500/10 border-red-500/30 text-red-300'
                        }`}
                    >
                        {msg.text}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={saving}
                    style={{ backgroundColor: form.buttonColor, color: form.buttonTextColor }}
                    className="px-7 py-3 rounded-md font-bold text-sm uppercase tracking-wider transition-opacity disabled:opacity-50 cursor-pointer"
                >
                    {saving ? 'Saving...' : 'Save design settings'}
                </button>
            </form>
        </section>
    );
}