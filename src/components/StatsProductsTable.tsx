'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

export interface StatsProductStoreLink {
    id: number;
    storeName: string;
    clicksCount: number;
}

export interface StatsProductRow {
    id: number;
    title: string;
    slug: string;
    viewsCount: number;
    categoryId: number;
    categoryTitle: string;
    storeLinks: StatsProductStoreLink[];
}

export interface StatsCategoryOption {
    id: number;
    title: string;
}

interface StatsProductsTableProps {
    products: StatsProductRow[];
    categories: StatsCategoryOption[];
    pageSize?: number;
}

export default function StatsProductsTable({
                                               products,
                                               categories,
                                               pageSize = 10,
                                           }: StatsProductsTableProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
    const [selectedStore, setSelectedStore] = useState<string>('all');
    const [currentPage, setCurrentPage] = useState(1);

    const storeOptions = useMemo(() => {
        const map = new Map<string, string>();
        for (const p of products) {
            for (const link of p.storeLinks) {
                const rawName = (link.storeName || '').trim() || 'Untitled';
                const key = rawName.toLowerCase();
                if (!map.has(key)) {
                    map.set(key, rawName);
                }
            }
        }
        return Array.from(map.entries())
            .map(([key, label]) => ({ key, label }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [products]);

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return products.filter((p) => {
            if (selectedCategoryId !== 'all' && String(p.categoryId) !== selectedCategoryId) {
                return false;
            }
            if (q && !p.title.toLowerCase().includes(q)) {
                return false;
            }
            if (selectedStore !== 'all') {
                const hasStore = p.storeLinks.some(
                    (l) => ((l.storeName || '').trim() || 'Untitled').toLowerCase() === selectedStore
                );
                if (!hasStore) return false;
            }
            return true;
        });
    }, [products, searchQuery, selectedCategoryId, selectedStore]);

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const paginatedProducts = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, safePage, pageSize]);

    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        selectedCategoryId !== 'all' ||
        selectedStore !== 'all';

    const handleResetFilters = () => {
        setSearchQuery('');
        setSelectedCategoryId('all');
        setSelectedStore('all');
        setCurrentPage(1);
    };

    const startItem = filteredProducts.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const endItem = Math.min(safePage * pageSize, filteredProducts.length);

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold uppercase tracking-wider">
                    Products and clicks to stores
                </h2>
                <div className="text-xs text-neutral-400">
                    Products found: <span className="font-bold text-white">{filteredProducts.length}</span>
                    {filteredProducts.length !== products.length && (
                        <span> from  {products.length}</span>
                    )}
                </div>
            </div>

            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                    }}
                    placeholder="Search by product name..."
                    className="bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2 text-sm text-white outline-none transition-colors"
                />

                <select
                    value={selectedCategoryId}
                    onChange={(e) => {
                        setSelectedCategoryId(e.target.value);
                        setCurrentPage(1);
                    }}
                    aria-label="Filter by category"
                    className="bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2 text-sm text-white outline-none transition-colors cursor-pointer"
                >
                    <option value="all">All categories</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                            {cat.title}
                        </option>
                    ))}
                </select>

                <select
                    value={selectedStore}
                    onChange={(e) => {
                        setSelectedStore(e.target.value);
                        setCurrentPage(1);
                    }}
                    aria-label="Filter by store"
                    className="bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2 text-sm text-white outline-none transition-colors cursor-pointer"
                >
                    <option value="all">All stores</option>
                    {storeOptions.map((st) => (
                        <option key={st.key} value={st.key}>
                            {st.label}
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    onClick={handleResetFilters}
                    disabled={!hasActiveFilters}
                    className="px-4 py-2 rounded-md bg-[#222228] hover:bg-neutral-700 disabled:opacity-40 disabled:pointer-events-none border border-neutral-700 text-xs font-semibold uppercase tracking-wider text-white transition-colors cursor-pointer"
                >
                    Clear filters
                </button>
            </div>

            <div className="overflow-x-auto bg-[#1A1A1E] border border-neutral-800 rounded-lg">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-neutral-800 text-xs uppercase text-neutral-400 bg-[#151519]">
                    <tr>
                        <th className="py-3.5 px-4">Product</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Views</th>
                        <th className="py-3.5 px-4">Clicks to stores</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80">
                    {paginatedProducts.map((p) => {
                        const visibleLinks =
                            selectedStore === 'all'
                                ? p.storeLinks
                                : p.storeLinks.filter(
                                    (l) =>
                                        ((l.storeName || '').trim() || 'Untitled').toLowerCase() ===
                                        selectedStore
                                );

                        const productClicks = visibleLinks.reduce(
                            (acc, l) => acc + l.clicksCount,
                            0
                        );

                        return (
                            <tr key={p.id} className="hover:bg-white/[0.02]">
                                <td className="py-3.5 px-4 font-semibold text-white">
                                    <Link
                                        href={`/product/${p.slug}`}
                                        className="hover:text-[var(--btn-color,#38BDF8)]"
                                    >
                                        {p.title}
                                    </Link>
                                </td>
                                <td className="py-3.5 px-4 text-neutral-400">{p.categoryTitle}</td>
                                <td className="py-3.5 px-4 font-bold">{p.viewsCount}</td>
                                <td className="py-3.5 px-4">
                                        <span className="font-bold text-[var(--btn-color,#38BDF8)] mr-3">
                                            {productClicks}
                                        </span>
                                    {visibleLinks.length > 0 && (
                                        <span className="text-xs text-neutral-400">
                                                (
                                            {visibleLinks
                                                .map((l) => `${l.storeName}: ${l.clicksCount}`)
                                                .join(', ')}
                                            )
                                            </span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}

                    {paginatedProducts.length === 0 && (
                        <tr>
                            <td colSpan={4} className="py-8 text-center text-neutral-500">
                                {products.length === 0
                                    ? 'No data yet'
                                    : 'No products found for the selected filters'}
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>

            {filteredProducts.length > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs text-neutral-400">
                    <div>
                        Показано <span className="font-semibold text-white">{startItem}–{endItem}</span> из{' '}
                        <span className="font-semibold text-white">{filteredProducts.length}</span>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                className="px-3 py-1.5 rounded bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] disabled:opacity-40 disabled:pointer-events-none text-white cursor-pointer"
                            >
                                ← Back
                            </button>

                            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                                const isActive = pageNum === safePage;
                                return (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => setCurrentPage(pageNum)}
                                        style={
                                            isActive
                                                ? {
                                                    backgroundColor: 'var(--btn-color, #38BDF8)',
                                                    color: 'var(--btn-text-color, #000000)',
                                                }
                                                : undefined
                                        }
                                        className={`min-w-[32px] px-2.5 py-1.5 rounded font-bold cursor-pointer transition-colors ${
                                            isActive
                                                ? ''
                                                : 'bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] text-neutral-300'
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                className="px-3 py-1.5 rounded bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] disabled:opacity-40 disabled:pointer-events-none text-white cursor-pointer"
                            >
                                Forward →
                            </button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}