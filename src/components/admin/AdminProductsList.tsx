'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AdminCategory, AdminProduct } from './AdminDashboard';

interface AdminProductsListProps {
    products: AdminProduct[];
    categories: AdminCategory[];
    onAddClick: () => void;
    onEdit: (product: AdminProduct) => void;
    onDelete: (productId: number, productTitle: string) => void;
}

const ITEMS_PER_PAGE = 15;

function extractAssetCategories(product: AdminProduct): string[] {
    const list: string[] = [];
    const add = (val: unknown) => {
        if (typeof val !== 'string') return;
        const clean = val.trim();
        if (clean && !list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
            list.push(clean);
        }
    };

    const raw = product.assetCategories;
    if (Array.isArray(raw)) {
        raw.forEach(add);
    } else if (typeof raw === 'string' && raw.trim()) {
        const trimmed = raw.trim();
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) parsed.forEach(add);
            } catch {
                trimmed.split(',').forEach(add);
            }
        } else {
            trimmed.split(',').forEach(add);
        }
    }

    if (product.assetCategory?.name) {
        add(product.assetCategory.name);
    }

    return list;
}

export default function AdminProductsList({
                                              products,
                                              categories,
                                              onAddClick,
                                              onEdit,
                                              onDelete,
                                          }: AdminProductsListProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
    const [selectedAssetCategory, setSelectedAssetCategory] = useState<string>('all');
    const [currentPage, setCurrentPage] = useState(1);

    const availableAssetCategories = useMemo(() => {
        const map = new Map<string, string>();
        for (const p of products) {
            for (const name of extractAssetCategories(p)) {
                const key = name.toLowerCase();
                if (!map.has(key)) {
                    map.set(key, name);
                }
            }
        }
        return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
    }, [products]);

    const filteredProducts = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();
        return products.filter((p) => {
            if (
                selectedCategoryId !== 'all' &&
                String(p.categoryId) !== selectedCategoryId
            ) {
                return false;
            }

            const productAssetCats = extractAssetCategories(p);
            if (selectedAssetCategory === 'none') {
                if (productAssetCats.length > 0 || p.assetCategoryId != null) {
                    return false;
                }
            } else if (selectedAssetCategory !== 'all') {
                const target = selectedAssetCategory.toLowerCase();
                const matchesName = productAssetCats.some((c) => c.toLowerCase() === target);
                const matchesLegacyId =
                    p.assetCategoryId != null && String(p.assetCategoryId) === selectedAssetCategory;
                if (!matchesName && !matchesLegacyId) {
                    return false;
                }
            }

            if (normalizedQuery) {
                const titleMatch = p.title.toLowerCase().includes(normalizedQuery);
                const slugMatch = p.slug.toLowerCase().includes(normalizedQuery);
                const assetCatMatch = productAssetCats.some((c) =>
                    c.toLowerCase().includes(normalizedQuery)
                );
                if (!titleMatch && !slugMatch && !assetCatMatch) {
                    return false;
                }
            }
            return true;
        });
    }, [products, searchQuery, selectedCategoryId, selectedAssetCategory]);

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
    const safeCurrentPage = Math.min(currentPage, totalPages);

    const paginatedProducts = useMemo(() => {
        const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
        return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredProducts, safeCurrentPage]);

    const hasActiveFilters =
        searchQuery.trim() !== '' ||
        selectedCategoryId !== 'all' ||
        selectedAssetCategory !== 'all';

    const handleAssetCategoryChange = (value: string) => {
        setSelectedAssetCategory(value);
        setCurrentPage(1);
    };

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        setCurrentPage(1);
    };

    const handleCategoryChange = (value: string) => {
        setSelectedCategoryId(value);
        setCurrentPage(1);
    };

    const resetFilters = () => {
        setSearchQuery('');
        setSelectedCategoryId('all');
        setSelectedAssetCategory('all');
        setCurrentPage(1);
    };

    const getVisiblePageNumbers = (): (number | 'ellipsis')[] => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }

        const pages: (number | 'ellipsis')[] = [1];
        if (safeCurrentPage > 3) {
            pages.push('ellipsis');
        }

        const start = Math.max(2, safeCurrentPage - 1);
        const end = Math.min(totalPages - 1, safeCurrentPage + 1);
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (safeCurrentPage < totalPages - 2) {
            pages.push('ellipsis');
        }
        pages.push(totalPages);

        return pages;
    };

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold uppercase tracking-wider">
                    Products in the catalog ({filteredProducts.length}
                    {hasActiveFilters ? ` из ${products.length}` : ''})
                </h1>
                <button
                    type="button"
                    onClick={onAddClick}
                    className="px-4 py-2 rounded-md bg-[var(--btn-color,#38BDF8)] hover:brightness-110 text-[var(--btn-text-color,#FFFFFF)] text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                >
                    + Add product
                </button>
            </div>

            {products.length > 0 && (
                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative flex-1">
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
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Type..."
                            className="w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md pl-9 pr-8 py-2 text-sm text-white placeholder-neutral-500 outline-none"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => handleSearchChange('')}
                                title="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <select
                        value={selectedCategoryId}
                        onChange={(e) => handleCategoryChange(e.target.value)}
                        aria-label="Filter by category"
                        className="sm:w-60 bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-neutral-200 outline-none cursor-pointer"
                    >
                        <option value="all">All categories</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={String(cat.id)}>
                                {cat.title}
                            </option>
                        ))}
                    </select>

                    <select
                        value={selectedAssetCategory}
                        onChange={(e) => handleAssetCategoryChange(e.target.value)}
                        aria-label="Filter by asset category"
                        className="sm:w-56 bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-2 text-sm text-neutral-200 outline-none cursor-pointer"
                    >
                        <option value="all">All asset categories</option>
                        <option value="none">Without asset category</option>
                        {availableAssetCategories.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="px-3 py-2 rounded-md bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-300 cursor-pointer shrink-0"
                        >
                            Reset
                        </button>
                    )}
                </div>
            )}

            {products.length === 0 ? (
                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-8 text-center text-neutral-400 text-sm">
                    There are no products yet. Click “+ Add product.”
                </div>
            ) : filteredProducts.length === 0 ? (
                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-8 text-center space-y-3">
                    <div className="text-neutral-400 text-sm">
                        No results found for the selected filters.
                    </div>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="px-3.5 py-1.5 rounded bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-white cursor-pointer"
                    >
                        Clear filters
                    </button>
                </div>
            ) : (
                <>
                    <div className="space-y-3">
                        {paginatedProducts.map((p) => {
                            const thumb =
                                p.coverImage ||
                                p.images.find((i) => i.isCover)?.url ||
                                p.images[0]?.url;
                            const productAssetCats = extractAssetCategories(p);
                            return (
                                <div
                                    key={p.id}
                                    className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-20 h-14 bg-[#121215] border border-neutral-800 rounded overflow-hidden shrink-0">
                                            {thumb ? (
                                                <img
                                                    src={thumb}
                                                    alt={p.title}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[10px] text-neutral-500">
                                                    No img
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/product/${p.slug}`}
                                                    target="_blank"
                                                    className="font-bold text-white hover:text-[var(--btn-color,#38BDF8)] transition-colors"
                                                >
                                                    {p.title}
                                                </Link>
                                                <span className="text-xs px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                                                    {p.category.title}
                                                </span>
                                                {productAssetCats.map((acName) => (
                                                    <span
                                                        key={acName}
                                                        className="text-xs px-2 py-0.5 rounded bg-[#1F2A33] border border-sky-500/30 text-sky-300"
                                                    >
                                                        {acName}
                                                    </span>
                                                ))}
                                                <span className="text-xs font-bold text-[var(--btn-color,#38BDF8)]">
                                                    {p.price}
                                                </span>
                                            </div>
                                            <div className="text-xs text-neutral-400 mt-1">
                                                Photo: {p.images.length} · Stores: {p.storeLinks.length} · Views: {p.viewsCount}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 self-end sm:self-center">
                                        <button
                                            type="button"
                                            onClick={() => onEdit(p)}
                                            className="px-3.5 py-1.5 rounded bg-[#242429] hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold cursor-pointer"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(p.id, p.title)}
                                            className="px-3.5 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold cursor-pointer"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {totalPages > 1 && (
                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
                            <div>
                                Shown {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1}–
                                {Math.min(safeCurrentPage * ITEMS_PER_PAGE, filteredProducts.length)} из{' '}
                                {filteredProducts.length}
                            </div>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={safeCurrentPage === 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="px-3 py-1.5 rounded bg-[#1A1A1E] hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none border border-neutral-800 text-neutral-200 cursor-pointer"
                                >
                                    Back
                                </button>

                                {getVisiblePageNumbers().map((item, idx) =>
                                    item === 'ellipsis' ? (
                                        <span key={`el-${idx}`} className="px-2 text-neutral-500">
                                            …
                                        </span>
                                    ) : (
                                        <button
                                            key={item}
                                            type="button"
                                            onClick={() => setCurrentPage(item)}
                                            style={
                                                safeCurrentPage === item
                                                    ? {
                                                        backgroundColor:
                                                            'var(--btn-color, #38BDF8)',
                                                        color: 'var(--btn-text-color, #FFFFFF)',
                                                    }
                                                    : undefined
                                            }
                                            className={`min-w-[32px] px-2.5 py-1.5 rounded border font-semibold cursor-pointer transition-colors ${
                                                safeCurrentPage === item
                                                    ? 'border-transparent'
                                                    : 'bg-[#1A1A1E] hover:bg-neutral-800 border-neutral-800 text-neutral-300'
                                            }`}
                                        >
                                            {item}
                                        </button>
                                    )
                                )}

                                <button
                                    type="button"
                                    disabled={safeCurrentPage === totalPages}
                                    onClick={() =>
                                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    className="px-3 py-1.5 rounded bg-[#1A1A1E] hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none border border-neutral-800 text-neutral-200 cursor-pointer"
                                >
                                    Forward
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}