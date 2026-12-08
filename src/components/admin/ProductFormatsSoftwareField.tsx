'use client';

import React, { useEffect, useState } from 'react';

export const DEFAULT_FORMAT_PRESETS = [
    '.FBX',
    '.OBJ',
    '.BLEND',
    '.MA / .MB',
    '.MAX',
    '.USD / .USDA',
    '.ZTL',
];

export const DEFAULT_SOFTWARE_PRESETS = [
    'Blender',
    'Maya',
    '3ds Max',
    'ZBrush',
    'Houdini',
    'Cinema 4D',
    'Substance 3D Painter',
    'Marmoset Toolbag',
    'Unreal Engine',
];

interface ProductFormatsSoftwareFieldProps {
    availableFormats: string[];
    selectedFormats: string[];
    onToggleFormat: (fmt: string) => void;
    customFormatInput: string;
    onChangeCustomFormatInput: (val: string) => void;
    onAddCustomFormat: () => void;
    addingFormat: boolean;
    softwareVersion: string;
    onChangeSoftwareVersion: (val: string) => void;
}

function parseSoftwareItems(raw: string): string[] {
    return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
}

export default function ProductFormatsSoftwareField({
                                                        availableFormats,
                                                        selectedFormats,
                                                        onToggleFormat,
                                                        customFormatInput,
                                                        onChangeCustomFormatInput,
                                                        onAddCustomFormat,
                                                        addingFormat,
                                                        softwareVersion,
                                                        onChangeSoftwareVersion,
                                                    }: ProductFormatsSoftwareFieldProps) {
    const [catalogSoftware, setCatalogSoftware] = useState<string[]>(DEFAULT_SOFTWARE_PRESETS);
    const [newSoftwareInput, setNewSoftwareInput] = useState('');
    const [addingSoftware, setAddingSoftware] = useState(false);

    const activeSoftwareList = parseSoftwareItems(softwareVersion);

    useEffect(() => {
        let cancelled = false;
        async function loadSoftware() {
            try {
                const res = await fetch('/api/admin/software');
                const data = await res.json().catch(() => ({}));
                if (!cancelled && res.ok && Array.isArray(data.software)) {
                    const dbNames: string[] = data.software
                        .map((s: { name?: string }) =>
                            typeof s?.name === 'string' ? s.name.trim() : ''
                        )
                        .filter(Boolean);
                    setCatalogSoftware(Array.from(new Set([...DEFAULT_SOFTWARE_PRESETS, ...dbNames])));
                }
            } catch {
            }
        }
        loadSoftware();
        return () => {
            cancelled = true;
        };
    }, []);

    const softwareOptions = Array.from(
        new Set([...catalogSoftware, ...activeSoftwareList])
    );

    const toggleSoftware = (sw: string) => {
        const exists = activeSoftwareList.some(
            (item) => item.toLowerCase() === sw.toLowerCase()
        );
        const next = exists
            ? activeSoftwareList.filter((item) => item.toLowerCase() !== sw.toLowerCase())
            : [...activeSoftwareList, sw];
        onChangeSoftwareVersion(next.join(', '));
    };

    const handleAddSoftwareForProduct = async () => {
        const clean = newSoftwareInput.trim();
        if (!clean) return;
        setAddingSoftware(true);

        if (!softwareOptions.some((item) => item.toLowerCase() === clean.toLowerCase())) {
            setCatalogSoftware((prev) => [...prev, clean]);
        }
        if (!activeSoftwareList.some((item) => item.toLowerCase() === clean.toLowerCase())) {
            onChangeSoftwareVersion([...activeSoftwareList, clean].join(', '));
        }
        setNewSoftwareInput('');

        try {
            const res = await fetch('/api/admin/software', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: clean }),
            });
            const data = await res.json().catch(() => ({}));
            const savedName = typeof data?.software?.name === 'string' ? data.software.name.trim() : clean;
            if (res.ok && savedName) {
                setCatalogSoftware((prev) =>
                    prev.some((item) => item.toLowerCase() === savedName.toLowerCase())
                        ? prev
                        : [...prev, savedName]
                );
            }
        } catch {
        } finally {
            setAddingSoftware(false);
        }
    };

    return (
        <div className="bg-[#121215] border border-neutral-800 rounded-lg p-4 space-y-5">
            <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs uppercase tracking-wider text-[var(--btn-color,#38BDF8)] font-bold">
                        Форматы файлов ({selectedFormats.length} выбрано)
                    </label>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                            type="text"
                            value={customFormatInput}
                            onChange={(e) => onChangeCustomFormatInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onAddCustomFormat();
                                }
                            }}
                            placeholder="Add format..."
                            className="flex-1 sm:w-48 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded px-3 py-1.5 text-xs outline-none"
                        />
                        <button
                            type="button"
                            onClick={onAddCustomFormat}
                            disabled={addingFormat || !customFormatInput.trim()}
                            className="px-4 py-2 rounded-md bg-[var(--btn-color,#38BDF8)] text-[var(--btn-text-color,#FFFFFF)] hover:brightness-110 disabled:opacity-40 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                        >
                            {addingFormat ? '...' : '+ Format'}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {availableFormats.map((fmt) => {
                        const active = selectedFormats.includes(fmt);
                        return (
                            <button
                                key={fmt}
                                type="button"
                                onClick={() => onToggleFormat(fmt)}
                                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[var(--btn-color,#38BDF8)] text-black border-[var(--btn-color,#38BDF8)]'
                                        : 'bg-[#1A1A1E] text-neutral-300 border-neutral-700 hover:border-neutral-500'
                                }`}
                            >
                                {fmt}
                            </button>
                        );
                    })}
                </div>
            </div>
            <div className="space-y-3 pt-3 border-t border-neutral-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs uppercase tracking-wider text-[var(--btn-color,#38BDF8)] font-bold">
                        Software ({activeSoftwareList.length} выбрано)
                    </label>
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <input
                            type="text"
                            value={newSoftwareInput}
                            onChange={(e) => setNewSoftwareInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddSoftwareForProduct();
                                }
                            }}
                            placeholder="Add a program..."
                            className="flex-1 sm:w-48 bg-[#1A1A1E] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded px-3 py-1.5 text-xs outline-none"
                        />
                        <button
                            type="button"
                            onClick={handleAddSoftwareForProduct}
                            disabled={addingSoftware || !newSoftwareInput.trim()}
                            className="px-4 py-2 rounded-md bg-[var(--btn-color,#38BDF8)] text-[var(--btn-text-color,#FFFFFF)] hover:brightness-110 disabled:opacity-40 text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                        >
                            {addingSoftware ? '...' : '+ Software'}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {softwareOptions.map((sw) => {
                        const active = activeSoftwareList.some(
                            (item) => item.toLowerCase() === sw.toLowerCase()
                        );
                        return (
                            <button
                                key={sw}
                                type="button"
                                onClick={() => toggleSoftware(sw)}
                                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                                    active
                                        ? 'bg-[var(--btn-color,#38BDF8)] text-black border-[var(--btn-color,#38BDF8)]'
                                        : 'bg-[#1A1A1E] text-neutral-300 border-neutral-700 hover:border-neutral-500'
                                }`}
                            >
                                {sw}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}