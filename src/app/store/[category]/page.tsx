import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import CatalogControls, {
    PaginationBar,
    SortOption,
} from '@/components/CatalogControls';

const PAGE_SIZE = 16;
const VALID_SORTS: SortOption[] = ['newest', 'oldest', 'price_asc', 'price_desc'];

interface StorePageProps {
    params: Promise<{ category: string }>;
    searchParams: Promise<{
        q?: string;
        software?: string;
        sort?: string;
        page?: string;
    }>;
}

const FILE_EXTENSIONS = new Set([
    '.fbx', '.obj', '.ztl', '.blend', '.max', '.ma', '.mb',
    '.usd', '.usda', '.usdc', '.abc', '.gltf', '.glb', '.dae', '.3ds',
    'fbx', 'obj', 'ztl', 'blend', 'max', 'ma', 'mb',
    'usd', 'usda', 'usdc', 'abc', 'gltf', 'glb', 'dae', '3ds',
]);

function extractProductSoftware(product: {
    softwareVersion?: string | null;
}): string[] {
    const raw = (product.softwareVersion ?? '').trim();
    if (!raw) return [];

    return raw
        .split(/[,;/|]+/)
        .map((item) => item.trim())
        .filter((item) => {
            if (!item) return false;
            if (item.startsWith('.')) return false;
            if (FILE_EXTENSIONS.has(item.toLowerCase())) return false;
            return true;
        });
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
    const softwareFilter = (resolvedSearch.software ?? '').trim().toLowerCase();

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

    const softwareMap = new Map<string, string>();
    for (const product of rawProducts) {
        for (const item of extractProductSoftware(product)) {
            const key = item.toLowerCase();
            if (!softwareMap.has(key)) {
                softwareMap.set(key, item);
            }
        }
    }
    const availableSoftware = Array.from(softwareMap.values()).sort((a, b) =>
        a.localeCompare(b)
    );

    const filteredProducts = rawProducts
        .filter((product) => {
            if (searchQuery) {
                const inTitle = product.title.toLowerCase().includes(searchQuery);
                const inTags = (product.tags ?? '').toLowerCase().includes(searchQuery);
                const inFormats = (product.formats ?? '').toLowerCase().includes(searchQuery);
                if (!inTitle && !inTags && !inFormats) {
                    return false;
                }
            }

            if (softwareFilter) {
                const productSoftware = extractProductSoftware(product).map((s) =>
                    s.toLowerCase()
                );
                const rawSw = (product.softwareVersion ?? '').toLowerCase();

                if (!productSoftware.includes(softwareFilter) && !rawSw.includes(softwareFilter)) {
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
            <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-neutral-800">
                <div className="flex flex-wrap items-center gap-3">
                    {allCategories.map((cat) => {
                        const isActive = cat.slug === currentCategory.slug;
                        return (
                            <Link
                                key={cat.id}
                                href={`/store/${cat.slug}`}
                                style={
                                    isActive
                                        ? {
                                            backgroundColor: 'var(--btn-color, #38BDF8)',
                                            color: 'var(--btn-text-color, #FFFFFF)',
                                            borderColor: 'var(--btn-color, #38BDF8)',
                                        }
                                        : undefined
                                }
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
                availableSoftware={availableSoftware}
                key={searchParams.toString()}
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
                            'No products found based on the specified search and filter criteria.ы.'
                        )}
                    </p>
                    <p className="text-neutral-500 text-sm">
                        {rawProducts.length === 0
                            ? 'Add your first product via the admin panel.'
                            : 'Try changing your search query or program, or resetting the filters.'}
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