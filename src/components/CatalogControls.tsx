'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type SortOption = 'newest' | 'oldest' | 'price_asc' | 'price_desc';

const VALID_SORTS: SortOption[] = ['newest', 'oldest', 'price_asc', 'price_desc'];

function normalizeSort(val: string | null): SortOption {
    return VALID_SORTS.includes(val as SortOption) ? (val as SortOption) : 'newest';
}

function parseListParam(raw: string | null, availableOptions: string[]): string[] {
    if (!raw) return [];
    const requested = raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    if (requested.length === 0) return [];

    const matched: string[] = [];
    for (const req of requested) {
        if (req.toLowerCase() === 'none') {
            if (!matched.some((m) => m.toLowerCase() === 'none')) {
                matched.push('none');
            }
            continue;
        }
        const found = availableOptions.find(
            (opt) => opt.toLowerCase() === req.toLowerCase()
        );
        const canonical = found || req;
        if (!matched.some((m) => m.toLowerCase() === canonical.toLowerCase())) {
            matched.push(canonical);
        }
    }
    return matched;
}

export interface AssetCategoryOption {
    id: number;
    name: string;
}

interface CatalogControlsProps {
    totalFilteredCount: number;
    currentPage: number;
    totalPages: number;
    availableFormats?: string[];
    availableAssetCategories?: AssetCategoryOption[];
}

export default function CatalogControls({
                                            totalFilteredCount,
                                            currentPage,
                                            totalPages,
                                            availableFormats = [],
                                            availableAssetCategories = [],
                                        }: CatalogControlsProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const assetCategoryNames = availableAssetCategories.map((ac) => ac.name);

    const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
    const [selectedFormats, setSelectedFormats] = useState<string[]>(() =>
        parseListParam(
            searchParams.get('formats') ?? searchParams.get('format') ?? searchParams.get('software'),
            availableFormats
        )
    );
    const [selectedAssetCategories, setSelectedAssetCategories] = useState<string[]>(() =>
        parseListParam(searchParams.get('assetCategory'), assetCategoryNames)
    );
    const [sortOption, setSortOption] = useState(normalizeSort(searchParams.get('sort')));
    const [formatsOpen, setFormatsOpen] = useState(false);
    const [assetCatsOpen, setAssetCatsOpen] = useState(false);

    const formatsRef = useRef<HTMLDivElement | null>(null);
    const assetCatsRef = useRef<HTMLDivElement | null>(null);
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setQueryText(searchParams.get('q') ?? '');
        setSelectedFormats(
            parseListParam(
                searchParams.get('formats') ?? searchParams.get('format') ?? searchParams.get('software'),
                availableFormats
            )
        );
        setSelectedAssetCategories(
            parseListParam(searchParams.get('assetCategory'), assetCategoryNames)
        );
        setSortOption(normalizeSort(searchParams.get('sort')));
    }, [searchParams, availableFormats, availableAssetCategories]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            if (formatsRef.current && !formatsRef.current.contains(target)) {
                setFormatsOpen(false);
            }
            if (assetCatsRef.current && !assetCatsRef.current.contains(target)) {
                setAssetCatsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        return () => {
            if (searchDebounceRef.current) {
                clearTimeout(searchDebounceRef.current);
            }
        };
    }, []);

    const allFormatsSelected =
        selectedFormats.length === 0 ||
        (availableFormats.length > 0 && selectedFormats.length === availableFormats.length);

    const formatsSummaryText = allFormatsSelected
        ? 'ALL'
        : selectedFormats.join(', ');

    const allAssetCatsSelected = selectedAssetCategories.length === 0;

    const assetCatsSummaryText = allAssetCatsSelected
        ? 'ALL'
        : selectedAssetCategories
            .map((item) => (item.toLowerCase() === 'none' ? 'Without asset category' : item))
            .join(', ');

    const buildAndPushUrl = (updates: {
        q?: string;
        formats?: string[];
        assetCategories?: string[];
        sort?: SortOption;
        page?: number;
    }) => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete('price');
        params.delete('priceMode');
        params.delete('software');
        params.delete('format');

        const nextQ = updates.q !== undefined ? updates.q.trim() : queryText.trim();
        const nextFormats = updates.formats !== undefined ? updates.formats : selectedFormats;
        const nextAssetCats =
            updates.assetCategories !== undefined
                ? updates.assetCategories
                : selectedAssetCategories;
        const nextSort = updates.sort ?? sortOption;
        const nextPage = updates.page ?? 1;

        if (nextQ) {
            params.set('q', nextQ);
        } else {
            params.delete('q');
        }

        const isAllFormatsNow =
            nextFormats.length === 0 ||
            (availableFormats.length > 0 && nextFormats.length === availableFormats.length);

        if (!isAllFormatsNow && nextFormats.length > 0) {
            params.set('formats', nextFormats.join(','));
        } else {
            params.delete('formats');
        }

        if (nextAssetCats.length > 0) {
            params.set('assetCategory', nextAssetCats.join(','));
        } else {
            params.delete('assetCategory');
        }

        if (nextSort !== 'newest') {
            params.set('sort', nextSort);
        } else {
            params.delete('sort');
        }

        if (nextPage > 1) {
            params.set('page', String(nextPage));
        } else {
            params.delete('page');
        }

        const qs = params.toString();
        const target = qs ? `${pathname}?${qs}` : pathname;
        const current = searchParams.toString()
            ? `${pathname}?${searchParams.toString()}`
            : pathname;

        if (target !== current) {
            router.replace(target, { scroll: false });
        }
    };

    const handleToggleAllFormats = () => {
        setSelectedFormats([]);
        buildAndPushUrl({ formats: [], page: 1 });
    };

    const handleToggleFormat = (fmt: string) => {
        const exists = selectedFormats.some(
            (item) => item.toLowerCase() === fmt.toLowerCase()
        );

        let nextList: string[];
        if (allFormatsSelected) {
            nextList = [fmt];
        } else if (exists) {
            nextList = selectedFormats.filter(
                (item) => item.toLowerCase() !== fmt.toLowerCase()
            );
        } else {
            nextList = [...selectedFormats, fmt];
        }
        if (availableFormats.length > 0 && nextList.length === availableFormats.length) {
            nextList = [];
        }

        setSelectedFormats(nextList);
        buildAndPushUrl({ formats: nextList, page: 1 });
    };

    const handleToggleAllAssetCats = () => {
        setSelectedAssetCategories([]);
        buildAndPushUrl({ assetCategories: [], page: 1 });
    };

    const handleToggleAssetCategory = (value: string) => {
        const exists = selectedAssetCategories.some(
            (item) => item.toLowerCase() === value.toLowerCase()
        );

        const nextList = exists
            ? selectedAssetCategories.filter(
                (item) => item.toLowerCase() !== value.toLowerCase()
            )
            : [...selectedAssetCategories, value];

        setSelectedAssetCategories(nextList);
        buildAndPushUrl({ assetCategories: nextList, page: 1 });
    };

    const scheduleSearchUpdate = (nextValue: string) => {
        if (searchDebounceRef.current) {
            clearTimeout(searchDebounceRef.current);
        }
        searchDebounceRef.current = setTimeout(() => {
            buildAndPushUrl({ q: nextValue, page: 1 });
        }, 200);
    };

    const flushSearchImmediate = (nextValue: string) => {
        if (searchDebounceRef.current) {
            clearTimeout(searchDebounceRef.current);
        }
        buildAndPushUrl({ q: nextValue, page: 1 });
    };

    const handleReset = () => {
        if (searchDebounceRef.current) {
            clearTimeout(searchDebounceRef.current);
        }
        setQueryText('');
        setSelectedFormats([]);
        setSelectedAssetCategories([]);
        setSortOption('newest');
        router.replace(pathname, { scroll: false });
    };

    const hasActiveFilters =
        queryText.trim().length > 0 ||
        !allFormatsSelected ||
        !allAssetCatsSelected ||
        sortOption !== 'newest';

    return (
        <div className="space-y-6 mb-8">
            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-3">
                    <label
                        htmlFor="product-search"
                        className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5"
                    >
                        Search by name and tags
                    </label>
                    <div className="relative">
                        <svg
                            className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 103.5 10.5a7.5 7.5 0 0013.15 6.15z"
                            />
                        </svg>
                        <input
                            id="product-search"
                            type="text"
                            value={queryText}
                            onChange={(e) => {
                                const val = e.target.value;
                                setQueryText(val);
                                scheduleSearchUpdate(val);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    flushSearchImmediate(queryText);
                                }
                            }}
                            placeholder="Search by name or tag..."
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md pl-9 pr-8 py-2 text-sm text-white placeholder:text-neutral-500 outline-none transition-colors"
                        />
                        {queryText && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQueryText('');
                                    flushSearchImmediate('');
                                }}
                                title="Clear search"
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                <div className="md:col-span-3" ref={formatsRef}>
                    <span className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5">
                        Formats
                    </span>
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setFormatsOpen((prev) => !prev);
                                setAssetCatsOpen(false);
                            }}
                            className="w-full bg-[#121215] border border-neutral-700 hover:border-neutral-600 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-white outline-none transition-colors cursor-pointer flex items-center justify-between gap-2 text-left"
                        >
                            <span className="truncate">{formatsSummaryText}</span>
                            <svg
                                className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                                    formatsOpen ? 'rotate-180' : ''
                                }`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>

                        {formatsOpen && (
                            <div className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto bg-[#1A1A1E] border border-neutral-700 rounded-md shadow-xl py-1.5">
                                <label className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800/80 cursor-pointer border-b border-neutral-800">
                                    <input
                                        type="checkbox"
                                        checked={allFormatsSelected}
                                        onChange={handleToggleAllFormats}
                                        className="w-4 h-4 rounded accent-[var(--btn-color,#38BDF8)] cursor-pointer"
                                    />
                                    <span>ALL</span>
                                </label>

                                {availableFormats.length > 0 ? (
                                    availableFormats.map((fmt) => {
                                        const isChecked =
                                            !allFormatsSelected &&
                                            selectedFormats.some(
                                                (item) => item.toLowerCase() === fmt.toLowerCase()
                                            );
                                        return (
                                            <label
                                                key={fmt}
                                                className="flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-800/70 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => handleToggleFormat(fmt)}
                                                    className="w-4 h-4 rounded accent-[var(--btn-color,#38BDF8)] cursor-pointer"
                                                />
                                                <span className="truncate">{fmt}</span>
                                            </label>
                                        );
                                    })
                                ) : (
                                    <div className="px-3 py-2 text-xs text-neutral-500">
                                        No formats available
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="md:col-span-3" ref={assetCatsRef}>
                    <span className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5">
                        Asset Category
                    </span>
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setAssetCatsOpen((prev) => !prev);
                                setFormatsOpen(false);
                            }}
                            className="w-full bg-[#121215] border border-neutral-700 hover:border-neutral-600 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-white outline-none transition-colors cursor-pointer flex items-center justify-between gap-2 text-left"
                        >
                            <span className="truncate">{assetCatsSummaryText}</span>
                            <svg
                                className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                                    assetCatsOpen ? 'rotate-180' : ''
                                }`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>

                        {assetCatsOpen && (
                            <div className="absolute z-30 mt-1.5 w-full max-h-64 overflow-y-auto bg-[#1A1A1E] border border-neutral-700 rounded-md shadow-xl py-1.5">
                                <label className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800/80 cursor-pointer border-b border-neutral-800">
                                    <input
                                        type="checkbox"
                                        checked={allAssetCatsSelected}
                                        onChange={handleToggleAllAssetCats}
                                        className="w-4 h-4 rounded accent-[var(--btn-color,#38BDF8)] cursor-pointer"
                                    />
                                    <span>ALL</span>
                                </label>

                                <label className="flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-300 hover:bg-neutral-800/70 cursor-pointer border-b border-neutral-800/60">
                                    <input
                                        type="checkbox"
                                        checked={selectedAssetCategories.some(
                                            (item) => item.toLowerCase() === 'none'
                                        )}
                                        onChange={() => handleToggleAssetCategory('none')}
                                        className="w-4 h-4 rounded accent-[var(--btn-color,#38BDF8)] cursor-pointer"
                                    />
                                    <span className="truncate">Without asset category</span>
                                </label>

                                {availableAssetCategories.length > 0 ? (
                                    availableAssetCategories.map((ac) => {
                                        const isChecked = selectedAssetCategories.some(
                                            (item) => item.toLowerCase() === ac.name.toLowerCase()
                                        );
                                        return (
                                            <label
                                                key={ac.id}
                                                className="flex items-center gap-2.5 px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-800/70 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => handleToggleAssetCategory(ac.name)}
                                                    className="w-4 h-4 rounded accent-[var(--btn-color,#38BDF8)] cursor-pointer"
                                                />
                                                <span className="truncate">{ac.name}</span>
                                            </label>
                                        );
                                    })
                                ) : (
                                    <div className="px-3 py-2 text-xs text-neutral-500">
                                        No asset categories available
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="md:col-span-3 flex items-end gap-2">
                    <div className="flex-1 min-w-0">
                        <label
                            htmlFor="catalog-sort"
                            className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5"
                        >
                            FILTER
                        </label>
                        <select
                            id="catalog-sort"
                            value={sortOption}
                            onChange={(e) => {
                                const val = normalizeSort(e.target.value);
                                setSortOption(val);
                                buildAndPushUrl({ sort: val, page: 1 });
                            }}
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-white outline-none transition-colors cursor-pointer"
                        >
                            <option value="newest">Newest first</option>
                            <option value="oldest">Old ones first</option>
                            <option value="price_asc">Price: low to high</option>
                            <option value="price_desc">Price: high to low</option>
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={!hasActiveFilters}
                        className="px-3 py-2 rounded-md border border-neutral-700 hover:border-neutral-500 disabled:opacity-35 disabled:pointer-events-none text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                        Reset
                    </button>
                </div>
            </div>

            <div className="flex items-center justify-between text-xs uppercase tracking-widest text-neutral-400">
                <span>
                    Products found:{' '}
                    <strong className="text-white font-bold">{totalFilteredCount}</strong>
                </span>
                {totalPages > 1 && (
                    <span>
                        Page <strong className="text-[var(--btn-color,#38BDF8)] font-bold">{currentPage}</strong> from{' '}
                        <strong className="text-white font-bold">{totalPages}</strong>
                    </span>
                )}
            </div>
        </div>
    );
}