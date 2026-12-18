import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import CatalogControls, { SortOption } from '@/components/CatalogControls';

import type { Metadata } from 'next';

export async function generateMetadata({
                                           params,
                                       }: {
    params: Promise<{ category: string }>;
}): Promise<Metadata> {
    const { category } = await params;

    const found = await prisma.category.findUnique({
        where: { slug: category },
        select: { title: true, coverUrl: true, slug: true },
    });

    if (!found) {
        return { title: 'Category not found' };
    }

    const description = `Browse ${found.title} 3D assets, formats, and store links on Max Marharit Store.`;

    return {
        title: found.title,
        description,
        alternates: {
            canonical: `/store/${found.slug}`,
        },
        openGraph: {
            title: found.title,
            description,
            images: found.coverUrl ? [{ url: found.coverUrl }] : undefined,
        },
    };
}


const PAGE_SIZE = 16;
const VALID_SORTS: SortOption[] = ['newest', 'oldest', 'price_asc', 'price_desc'];

type StoreSearchParams = {
    q?: string;
    formats?: string;
    format?: string;
    software?: string;
    assetCategory?: string;
    sort?: string;
    page?: string;
};

interface StorePageProps {
    params: Promise<{ category: string }>;
    searchParams: Promise<StoreSearchParams>;
}

function extractProductFormats(product: {
    formats?: string | null;
    fileFormat?: string | null;
}): string[] {
    const raw = (product.formats || product.fileFormat || '').trim();
    if (!raw) return [];
    let items: string[] = [];
    if (raw.startsWith('[')) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
                items = parsed.map((v) => String(v));
            }
        } catch {
            items = raw.split(/[,;|]+/);
        }
    } else {
        items = raw.split(/[,;|]+/);
    }
    return items
        .map((item) =>
            item
                .trim()
                .replace(/^\[+|\]+$/g, '')
                .replace(/^["']+|["']+$/g, '')
                .trim()
        )
        .filter(Boolean);
}

function extractProductAssetCategories(product: {
    assetCategories?: string | null;
    assetCategory?: { id: number; name: string } | null;
}): string[] {
    const list: string[] = [];
    const add = (val: unknown) => {
        if (typeof val !== 'string') return;
        const clean = val
            .trim()
            .replace(/^\[+|\]+$/g, '')
            .replace(/^["']+|["']+$/g, '')
            .trim();
        if (clean && !list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
            list.push(clean);
        }
    };

    const raw = (product.assetCategories || '').trim();
    if (raw) {
        if (raw.startsWith('[')) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    parsed.forEach(add);
                } else {
                    raw.split(/[,;|]+/).forEach(add);
                }
            } catch {
                raw.split(/[,;|]+/).forEach(add);
            }
        } else {
            raw.split(/[,;|]+/).forEach(add);
        }
    }

    if (product.assetCategory?.name) {
        add(product.assetCategory.name);
    }

    return list;
}

function extractNumbers(rawPrice: string): number[] {
    const normalized = rawPrice.replace(',', '.');
    const matches = normalized.match(/\d+(\.\d+)?/g);
    if (!matches) return [];
    return matches
        .map((m) => Number.parseFloat(m))
        .filter((n) => Number.isFinite(n));
}

function parsePriceValue(rawPrice: string, fallbackValue?: number | null): number | null {
    const nums = extractNumbers(rawPrice);
    if (nums.length > 0) {
        return nums[0];
    }
    if (typeof fallbackValue === 'number' && Number.isFinite(fallbackValue) && fallbackValue > 0) {
        return fallbackValue;
    }
    return null;
}

function buildPageHref(page: number, resolvedSearch: StoreSearchParams): string {
    const params = new URLSearchParams();
    if (resolvedSearch.q?.trim()) {
        params.set('q', resolvedSearch.q.trim());
    }
    const rawFormats =
        resolvedSearch.formats ??
        resolvedSearch.format ??
        resolvedSearch.software ??
        '';
    if (rawFormats.trim()) {
        params.set('formats', rawFormats.trim());
    }
    if (resolvedSearch.assetCategory?.trim()) {
        params.set('assetCategory', resolvedSearch.assetCategory.trim());
    }
    if (resolvedSearch.sort && resolvedSearch.sort !== 'newest') {
        params.set('sort', resolvedSearch.sort);
    }
    if (page > 1) {
        params.set('page', String(page));
    }
    const query = params.toString();
    return query ? `?${query}` : '?';
}

function PaginationBar(props: {
    currentPage: number;
    totalPages: number;
    searchParams: StoreSearchParams;
}) {
    const { currentPage, totalPages, searchParams } = props;
    if (totalPages <= 1) {
        return null;
    }
    const pages: (number | 'ellipsis')[] = [];
    const delta = 1;
    for (let i = 1; i <= totalPages; i++) {
        if (
            i === 1 ||
            i === totalPages ||
            (i >= currentPage - delta && i <= currentPage + delta)
        ) {
            pages.push(i);
        } else if (pages[pages.length - 1] !== 'ellipsis') {
            pages.push('ellipsis');
        }
    }
    return (
        <nav
            aria-label="Pagination"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
            {currentPage > 1 ? (
                <Link
                    href={buildPageHref(currentPage - 1, searchParams)}
                    className="px-3.5 py-2 rounded border border-neutral-800 bg-[#1A1A1E] text-xs uppercase tracking-wider text-neutral-300 hover:text-white hover:border-neutral-600 transition-colors"
                >
                    Prev
                </Link>
            ) : (
                <span className="px-3.5 py-2 rounded border border-neutral-900 bg-[#151518] text-xs uppercase tracking-wider text-neutral-600 cursor-not-allowed">
                    Prev
                </span>
            )}
            {pages.map((item, idx) => {
                if (item === 'ellipsis') {
                    return (
                        <span
                            key={`ellipsis-${idx}`}
                            className="px-2.5 py-2 text-xs text-neutral-500 select-none"
                        >
                            ...
                        </span>
                    );
                }
                const isActive = item === currentPage;
                return (
                    <Link
                        key={item}
                        href={buildPageHref(item, searchParams)}
                        aria-current={isActive ? 'page' : undefined}
                        style={
                            isActive
                                ? {
                                    backgroundColor: 'var(--btn-color, #3B9EE8)',
                                    color: 'var(--btn-text-color, #FFFFFF)',
                                    borderColor: 'var(--btn-color, #3B9EE8)',
                                }
                                : undefined
                        }
                        className={`min-w-[38px] text-center px-3 py-2 rounded border text-xs font-semibold transition-colors ${
                            isActive
                                ? ''
                                : 'border-neutral-800 bg-[#1A1A1E] text-neutral-300 hover:text-white hover:border-neutral-600'
                        }`}
                    >
                        {item}
                    </Link>
                );
            })}
            {currentPage < totalPages ? (
                <Link
                    href={buildPageHref(currentPage + 1, searchParams)}
                    className="px-3.5 py-2 rounded border border-neutral-800 bg-[#1A1A1E] text-xs uppercase tracking-wider text-neutral-300 hover:text-white hover:border-neutral-600 transition-colors"
                >
                    Next
                </Link>
            ) : (
                <span className="px-3.5 py-2 rounded border border-neutral-900 bg-[#151518] text-xs uppercase tracking-wider text-neutral-600 cursor-not-allowed">
                    Next
                </span>
            )}
        </nav>
    );
}

async function StoreCategoryContent({ params, searchParams }: StorePageProps) {
    const [{ category: categorySlug }, resolvedSearch] = await Promise.all([
        params,
        searchParams,
    ]);
    const allCategories = await prisma.category.findMany({
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
    });
    const currentCategory = allCategories.find((c) => c.slug === categorySlug);
    if (!currentCategory) {
        notFound();
    }
    await prisma.category
        .update({
            where: { id: currentCategory.id },
            data: { viewsCount: { increment: 1 } },
        })
        .catch(() => null);

    const sortOption: SortOption = VALID_SORTS.includes(resolvedSearch.sort as SortOption)
        ? (resolvedSearch.sort as SortOption)
        : 'newest';
    const searchQuery = (resolvedSearch.q ?? '').trim().toLowerCase();
    const selectedAssetCategories = (resolvedSearch.assetCategory ?? '')
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
    const selectedFormats = (
        resolvedSearch.formats ??
        resolvedSearch.format ??
        resolvedSearch.software ??
        ''
    )
        .split(',')
        .map((f) => f.trim().toLowerCase())
        .filter(Boolean);

    const rawProducts = await prisma.product.findMany({
        where: { categoryId: currentCategory.id },
        orderBy: {
            createdAt: sortOption === 'oldest' ? 'asc' : 'desc',
        },
        select: {
            id: true,
            slug: true,
            title: true,
            price: true,
            priceValue: true,
            tags: true,
            formats: true,
            fileFormat: true,
            softwareVersion: true,
            assetCategoryId: true,
            assetCategories: true,
            assetCategory: {
                select: {
                    id: true,
                    name: true,
                },
            },
            coverImage: true,
            createdAt: true,
            images: {
                orderBy: { order: 'asc' },
                take: 1,
                select: {
                    url: true,
                    order: true,
                },
            },
        },
    });

    const formatMap = new Map<string, string>();
    const assetCategoryMap = new Map<string, { id: number; name: string }>();
    for (const product of rawProducts) {
        for (const item of extractProductFormats(product)) {
            const key = item.toLowerCase();
            if (!formatMap.has(key)) {
                formatMap.set(key, item);
            }
        }
        const productAssetCats = extractProductAssetCategories(product);
        for (const name of productAssetCats) {
            const key = name.toLowerCase();
            if (!assetCategoryMap.has(key)) {
                const id =
                    product.assetCategory?.name.toLowerCase() === key
                        ? product.assetCategory.id
                        : assetCategoryMap.size + 1;
                assetCategoryMap.set(key, { id, name });
            }
        }
    }

    const availableFormats = Array.from(formatMap.values()).sort((a, b) =>
        a.localeCompare(b)
    );
    const availableAssetCategories = Array.from(assetCategoryMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
    );

    const filteredProducts = rawProducts
        .filter((product) => {
            const productAssetCats = extractProductAssetCategories(product);
            if (selectedAssetCategories.length > 0) {
                const wantsNone = selectedAssetCategories.includes('none');
                const selectedNamesOrIds = selectedAssetCategories.filter((c) => c !== 'none');

                const isWithoutCategory =
                    productAssetCats.length === 0 && product.assetCategoryId == null;
                const matchesNamedOrId =
                    selectedNamesOrIds.length > 0 &&
                    selectedNamesOrIds.some((sel) => {
                        const byName = productAssetCats.some((c) => c.toLowerCase() === sel);
                        const byLegacyId =
                            product.assetCategoryId != null &&
                            String(product.assetCategoryId) === sel;
                        return byName || byLegacyId;
                    });

                const matchesAssetCategory =
                    (wantsNone && isWithoutCategory) || matchesNamedOrId;
                if (!matchesAssetCategory) {
                    return false;
                }
            }
            if (selectedFormats.length > 0) {
                const productFormats = extractProductFormats(product).map((f) =>
                    f.toLowerCase()
                );
                const rawFmt = (product.formats || product.fileFormat || '').toLowerCase();
                const matchesAny = selectedFormats.some(
                    (sel) => productFormats.includes(sel) || rawFmt.includes(sel)
                );
                if (!matchesAny) {
                    return false;
                }
            }
            if (searchQuery) {
                const inTitle = product.title.toLowerCase().includes(searchQuery);
                const inTags = (product.tags ?? '').toLowerCase().includes(searchQuery);
                const inFormats = (product.formats ?? '').toLowerCase().includes(searchQuery);
                const inAssetCategory = productAssetCats.some((c) =>
                    c.toLowerCase().includes(searchQuery)
                );
                if (!inTitle && !inTags && !inFormats && !inAssetCategory) {
                    return false;
                }
            }
            return true;
        })
        .sort((a, b) => {
            if (sortOption === 'price_asc' || sortOption === 'price_desc') {
                const priceA = parsePriceValue(a.price, a.priceValue);
                const priceB = parsePriceValue(b.price, b.priceValue);
                const numA =
                    priceA !== null ? priceA : sortOption === 'price_asc' ? Infinity : -Infinity;
                const numB =
                    priceB !== null ? priceB : sortOption === 'price_asc' ? Infinity : -Infinity;
                if (numA !== numB) {
                    return sortOption === 'price_asc' ? numA - numB : numB - numA;
                }
            }
            const timeA = new Date(a.createdAt).getTime();
            const timeB = new Date(b.createdAt).getTime();
            return sortOption === 'oldest' ? timeA - timeB : timeB - timeA;
        });

    const totalFilteredCount = filteredProducts.length;
    const totalPages = Math.max(1, Math.ceil(totalFilteredCount / PAGE_SIZE));
    const parsedPage = Number.parseInt(resolvedSearch.page ?? '1', 10);
    const currentPage =
        Number.isFinite(parsedPage) && parsedPage >= 1
            ? Math.min(parsedPage, totalPages)
            : 1;
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const paginatedProducts = filteredProducts.slice(
        startIndex,
        startIndex + PAGE_SIZE
    );

    return (
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
            <div className="flex flex-col items-center gap-3 pb-8 mb-8 border-b border-neutral-800">
                <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8">
                    {allCategories.map((cat) => {
                        const isActive = cat.slug === currentCategory.slug;
                        return (
                            <Link
                                key={cat.id}
                                href={`/store/${cat.slug}`}
                                style={
                                    isActive
                                        ? { color: 'var(--btn-color, #38BDF8)' }
                                        : undefined
                                }
                                className={`font-heading text-sm sm:text-base font-extrabold uppercase tracking-wider transition-colors ${
                                    isActive
                                        ? ''
                                        : 'text-neutral-300 hover:text-white'
                                }`}
                            >
                                {cat.title}
                            </Link>
                        );
                    })}
                </div>
                <div className="text-xs uppercase tracking-widest text-neutral-400">
                    Total in category:{' '}
                    <span className="text-white font-semibold">{rawProducts.length}</span>
                </div>
            </div>
            <CatalogControls
                totalFilteredCount={totalFilteredCount}
                currentPage={currentPage}
                totalPages={totalPages}
                availableFormats={availableFormats}
                availableAssetCategories={availableAssetCategories}
            />
            {paginatedProducts.length > 0 ? (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
                        {paginatedProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                    <PaginationBar
                        currentPage={currentPage}
                        totalPages={totalPages}
                        searchParams={resolvedSearch}
                    />
                </>
            ) : (
                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg py-20 px-6 text-center">
                    <p className="text-neutral-400 text-base mb-2">
                        {rawProducts.length === 0 ? (
                            <>
                                In the category{' '}
                                <span className="text-white font-semibold">
                                    {currentCategory.title}
                                </span>{' '}
                                no products yet.
                            </>
                        ) : (
                            'No products found based on the specified search and filter criteria.'
                        )}
                    </p>
                    <p className="text-neutral-500 text-sm">
                        {rawProducts.length === 0
                            ? 'Add your first product via the admin panel.'
                            : 'Try changing your search query or format, or resetting the filters.'}
                    </p>
                </div>
            )}
        </main>
    );
}

export default function StoreCategoryPage({
                                              params,
                                              searchParams,
                                          }: StorePageProps) {
    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />
            <Suspense
                fallback={
                    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 text-neutral-400 text-sm uppercase tracking-wider">
                        Loading category...
                    </main>
                }
            >
                <StoreCategoryContent params={params} searchParams={searchParams} />
            </Suspense>
            <Footer />
        </div>
    );
}