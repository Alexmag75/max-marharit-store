'use client';

import React, { useEffect, useState } from 'react';
import {
    DEFAULT_FORMAT_PRESETS,
    DEFAULT_SOFTWARE_PRESETS,
} from '@/components/admin/ProductFormatsSoftwareField';

interface NamedOption {
    id?: number;
    name: string;
}

export default function FormatsSoftwareManager() {
    const [formats, setFormats] = useState<string[]>(DEFAULT_FORMAT_PRESETS);
    const [software, setSoftware] = useState<string[]>(DEFAULT_SOFTWARE_PRESETS);

    const [newFormat, setNewFormat] = useState('');
    const [newSoftware, setNewSoftware] = useState('');

    const [loading, setLoading] = useState(true);
    const [savingFormat, setSavingFormat] = useState(false);
    const [savingSoftware, setSavingSoftware] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function loadAll() {
            setLoading(true);
            try {
                const [fmtRes, swRes] = await Promise.all([
                    fetch('/api/admin/formats'),
                    fetch('/api/admin/software'),
                ]);

                const fmtData = await fmtRes.json().catch(() => ({}));
                const swData = await swRes.json().catch(() => ({}));

                if (!cancelled) {
                    if (fmtRes.ok && Array.isArray(fmtData.formats)) {
                        const dbFormats = fmtData.formats
                            .map((f: NamedOption) => (typeof f.name === 'string' ? f.name.trim() : ''))
                            .filter(Boolean);
                        setFormats(Array.from(new Set([...DEFAULT_FORMAT_PRESETS, ...dbFormats])));
                    }

                    if (swRes.ok && Array.isArray(swData.software)) {
                        const dbSoftware = swData.software
                            .map((s: NamedOption) => (typeof s.name === 'string' ? s.name.trim() : ''))
                            .filter(Boolean);
                        setSoftware(Array.from(new Set([...DEFAULT_SOFTWARE_PRESETS, ...dbSoftware])));
                    }
                }
            } catch {
                if (!cancelled) {
                    setStatusMsg({ type: 'err', text: 'Failed to load lists from the database' });
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadAll();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleAddFormat = async () => {
        const clean = newFormat.trim();
        if (!clean) return;
        setSavingFormat(true);
        setStatusMsg(null);
        try {
            const res = await fetch('/api/admin/formats', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: clean }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setStatusMsg({ type: 'err', text: data.error || 'Error adding format' });
                return;
            }
            const savedName = data?.format?.name?.trim() || clean;
            setFormats((prev) =>
                prev.some((x) => x.toLowerCase() === savedName.toLowerCase())
                    ? prev
                    : [...prev, savedName]
            );
            setNewFormat('');
            setStatusMsg({ type: 'ok', text: `Format «${savedName}» saved in the directory` });
        } catch {
            setStatusMsg({ type: 'err', text: 'Network error when adding a format' });
        } finally {
            setSavingFormat(false);
        }
    };

    const handleDeleteFormat = async (name: string) => {
        setStatusMsg(null);
        try {
            const res = await fetch('/api/admin/formats', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setStatusMsg({ type: 'err', text: data.error || 'Error deleting format' });
                return;
            }
            setFormats((prev) => prev.filter((x) => x.toLowerCase() !== name.toLowerCase()));
            setStatusMsg({ type: 'ok', text: `Format «${name}» removed from the directory` });
        } catch {
            setStatusMsg({ type: 'err', text: 'Network error while deleting format' });
        }
    };

    const handleAddSoftware = async () => {
        const clean = newSoftware.trim();
        if (!clean) return;
        setSavingSoftware(true);
        setStatusMsg(null);
        try {
            const res = await fetch('/api/admin/software', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: clean }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setStatusMsg({ type: 'err', text: data.error || 'Error adding program' });
                return;
            }
            const savedName = data?.software?.name?.trim() || clean;
            setSoftware((prev) =>
                prev.some((x) => x.toLowerCase() === savedName.toLowerCase())
                    ? prev
                    : [...prev, savedName]
            );
            setNewSoftware('');
            setStatusMsg({ type: 'ok', text: `Program «${savedName}» saved in the directory` });
        } catch {
            setStatusMsg({ type: 'err', text: 'Network error when adding a program' });
        } finally {
            setSavingSoftware(false);
        }
    };

    const handleDeleteSoftware = async (name: string) => {
        setStatusMsg(null);
        try {
            const res = await fetch('/api/admin/software', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setStatusMsg({ type: 'err', text: data.error || 'Error removing program' });
                return;
            }
            setSoftware((prev) => prev.filter((x) => x.toLowerCase() !== name.toLowerCase()));
            setStatusMsg({ type: 'ok', text: `Program «${name}» removed from the directory` });
        } catch {
            setStatusMsg({ type: 'err', text: 'Network error while removing the program' });
        }
    };

    return (
        <section className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 sm:p-8 space-y-8">
            <div>
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    File Formats and Programs (Reference Guides)
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                    The changes here apply to new and edited product cards and do not break products that have already been saved.
                </p>
            </div>

            {statusMsg && (
                <div
                    className={`text-sm px-4 py-2.5 rounded-md border ${
                        statusMsg.type === 'ok'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-red-500/10 border-red-500/30 text-red-300'
                    }`}
                >
                    {statusMsg.text}
                </div>
            )}

            {loading ? (
                <div className="text-sm text-neutral-400">Loading reference data...</div>
            ) : (
                <>
                    <div className="bg-[#121215] border border-neutral-800 rounded-lg p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xs uppercase tracking-wider text-[var(--btn-color,#38BDF8)] font-bold">
                                File formats ({formats.length})
                            </h2>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <input
                                    type="text"
                                    value={newFormat}
                                    onChange={(e) => setNewFormat(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddFormat();
                                        }
                                    }}
                                    placeholder="For example: .GLB или .FBX"
                                    className="flex-1 sm:w-52 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded px-3 py-1.5 text-xs outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddFormat}
                                    disabled={savingFormat || !newFormat.trim()}
                                    style={{
                                        backgroundColor: 'var(--btn-color, #38BDF8)',
                                        color: 'var(--btn-text-color, #FFFFFF)',
                                    }}
                                    className="px-4 py-2 rounded-md hover:brightness-110 disabled:opacity-40 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                                >
                                    {savingFormat ? '...' : '+ Format'}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {formats.map((fmt) => (
                                <div
                                    key={fmt}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#1A1A1E] border border-neutral-700 text-xs font-semibold text-neutral-200"
                                >
                                    <span>{fmt}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteFormat(fmt)}
                                        title={`Remove format ${fmt}`}
                                        className="text-neutral-400 hover:text-red-400 leading-none cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[#121215] border border-neutral-800 rounded-lg p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="text-xs uppercase tracking-wider text-[var(--btn-color,#38BDF8)] font-bold">
                                Software ({software.length})
                            </h2>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <input
                                    type="text"
                                    value={newSoftware}
                                    onChange={(e) => setNewSoftware(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddSoftware();
                                        }
                                    }}
                                    placeholder="For example: RizomUV or Marvelous Designer"
                                    className="flex-1 sm:w-52 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded px-3 py-1.5 text-xs outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddSoftware}
                                    disabled={savingSoftware || !newSoftware.trim()}
                                    style={{
                                        backgroundColor: 'var(--btn-color, #38BDF8)',
                                        color: 'var(--btn-text-color, #FFFFFF)',
                                    }}
                                    className="px-4 py-2 rounded-md hover:brightness-110 disabled:opacity-40 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                                >
                                    {savingSoftware ? '...' : '+ Software'}
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {software.map((sw) => (
                                <div
                                    key={sw}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#1A1A1E] border border-neutral-700 text-xs font-semibold text-neutral-200"
                                >
                                    <span>{sw}</span>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteSoftware(sw)}
                                        title={`Remove program ${sw}`}
                                        className="text-neutral-400 hover:text-red-400 leading-none cursor-pointer"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}