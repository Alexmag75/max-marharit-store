'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export type SortOption = 'newest' | 'oldest' | 'price_asc' | 'price_desc';

const VALID_SORTS: SortOption[] = ['newest', 'oldest', 'price_asc', 'price_desc'];

function normalizeSort(val: string | null): SortOption {
    return VALID_SORTS.includes(val as SortOption) ? (val as SortOption) : 'newest';
}

interface CatalogControlsProps {
    totalFilteredCount: number;
    currentPage: number;
    totalPages: number;
    availableFormats?: string[];
}

export default function CatalogControls({
                                            totalFilteredCount,
                                            currentPage,
                                            totalPages,
                                            availableFormats = [],
                                        }: CatalogControlsProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
    const [formatFilter, setFormatFilter] = useState(searchParams.get('format') ?? '');
    const [sortOption, setSortOption] = useState(normalizeSort(searchParams.get('sort')));

    useEffect(() => {
        setQueryText(searchParams.get('q') ?? '');
        setFormatFilter(searchParams.get('format') ?? '');
        setSortOption(normalizeSort(searchParams.get('sort')));
    }, [searchParams]);

    const buildAndPushUrl = (updates: {
        q?: string;
        format?: string;
        sort?: SortOption;
        page?: number;
    }) => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete('price');
        params.delete('priceMode');
        params.delete('software');

        const nextQ = updates.q !== undefined ? updates.q.trim() : queryText.trim();
        const nextFormat =
            updates.format !== undefined ? updates.format.trim() : formatFilter.trim();
        const nextSort = updates.sort ?? sortOption;
        const nextPage = updates.page ?? 1;

        if (nextQ) {
            params.set('q', nextQ);
        } else {
            params.delete('q');
        }

        if (nextFormat) {
            params.set('format', nextFormat);
        } else {
            params.delete('format');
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

    const handleReset = () => {
        setQueryText('');
        setFormatFilter('');
        setSortOption('newest');
        router.replace(pathname, { scroll: false });
    };

    const hasActiveFilters =
        queryText.trim().length > 0 ||
        formatFilter.trim().length > 0 ||
        sortOption !== 'newest';

    return (
        <div className="space-y-6 mb-8">
            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">

                <div className="md:col-span-4">
                    <label
                        htmlFor="product-search"
                        className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5"
                    >
                        Search by name and tags
                    </label>
                    <div className="relative">
                        <input
                            id="product-search"
                            type="text"
                            value={queryText}
                            onChange={(e) => setQueryText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    buildAndPushUrl({ q: queryText, page: 1 });
                                }
                            }}
                            placeholder="Name or tag (Enter)..."
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2 pr-8 text-sm text-white placeholder:text-neutral-500 outline-none transition-colors"
                        />
                        {queryText && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQueryText('');
                                    buildAndPushUrl({ q: '', page: 1 });
                                }}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                <div className="md:col-span-4">
                    <label
                        htmlFor="format-filter"
                        className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5"
                    >
                        Formats
                    </label>
                    <select
                        id="format-filter"
                        value={formatFilter}
                        onChange={(e) => {
                            const val = e.target.value;
                            setFormatFilter(val);
                            buildAndPushUrl({ format: val, page: 1 });
                        }}
                        className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-white outline-none transition-colors cursor-pointer"
                    >
                        <option value="">All formats</option>
                        {availableFormats.map((fmt) => (
                            <option key={fmt} value={fmt}>
                                {fmt}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="md:col-span-4 flex items-end gap-2">
                    <div className="flex-1 min-w-0">
                        <label
                            htmlFor="catalog-sort"
                            className="block text-[11px] uppercase tracking-widest text-neutral-400 font-bold mb-1.5"
                        >
                            Sorting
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

export function PaginationBar({
                                  currentPage,
                                  totalPages,
                              }: {
    currentPage: number;
    totalPages: number;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    if (totalPages <= 1) return null;

    const goToPage = (page: number) => {
        const safePage = Math.max(1, Math.min(totalPages, page));
        const params = new URLSearchParams(searchParams.toString());
        if (safePage > 1) {
            params.set('page', String(safePage));
        } else {
            params.delete('page');
        }
        const qs = params.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

    return (
        <nav
            aria-label="Product pagination"
            className="mt-10 pt-6 border-t border-neutral-800 flex flex-wrap items-center justify-center gap-2"
        >
            <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                className="px-3.5 py-2 rounded-md bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] disabled:opacity-35 disabled:pointer-events-none text-xs font-bold uppercase tracking-wider text-neutral-200 transition-colors cursor-pointer"
            >
                ← Back
            </button>

            {pages.map((p) => {
                const isCurrent = p === currentPage;
                return (
                    <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`min-w-[38px] px-3 py-2 rounded-md text-xs font-extrabold tracking-wider transition-colors cursor-pointer ${
                            isCurrent
                                ? 'bg-[var(--btn-color,#38BDF8)] text-black shadow-md shadow-[var(--btn-color,#38BDF8)]/20'
                                : 'bg-[#1A1A1E] border border-neutral-800 text-neutral-300 hover:border-neutral-600 hover:text-white'
                        }`}
                    >
                        {p}
                    </button>
                );
            })}

            <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="px-3.5 py-2 rounded-md bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] disabled:opacity-35 disabled:pointer-events-none text-xs font-bold uppercase tracking-wider text-neutral-200 transition-colors cursor-pointer"
            >
                Forward →
            </button>
        </nav>
    );
}