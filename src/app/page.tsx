import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CategoryCard3D from '@/components/CategoryCard3D';

const LEGACY_CATEGORY_IMAGES: Record<string, string> = {
    tutorials: '/uploads/category/Tutorials.jpg',
    kitbashes: '/uploads/category/Kitbashes.jpg',
    '3d-models': '/uploads/category/Models.jpg',
};

function getDesktopColumns(count: number): number {
    if (count <= 4) return 4;
    if (count === 5) return 5;
    return Math.min(5, Math.ceil(count / 2));
}

async function HomeCategories() {
    const categories = await prisma.category.findMany({
        where: { isVisible: true },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
        include: {
            _count: { select: { products: true } },
        },
    });

    const cols = getDesktopColumns(categories.length);
    const gapPx = 28;
    const desktopWidth = `calc((100% - ${(cols - 1) * gapPx}px) / ${cols})`;

    return (
        <div
            style={{ '--card-lg-w': desktopWidth } as React.CSSProperties}
            className="flex flex-wrap justify-center gap-6 lg:gap-7"
        >
            {categories.map((cat) => (
                <div
                    key={cat.id}
                    className="w-full sm:w-[calc(50%-12px)] lg:w-[var(--card-lg-w)]"
                >
                    <CategoryCard3D
                        slug={cat.slug}
                        title={cat.title}
                        productsCount={cat._count.products}
                        imageUrl={cat.coverUrl || LEGACY_CATEGORY_IMAGES[cat.slug] || ''}
                    />
                </div>
            ))}
        </div>
    );
}

export default function Home() {
    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />

            <main className="flex-1 max-w-[1560px] w-full mx-auto px-6 py-10 flex flex-col justify-center">
                <div className="mb-8 text-center">
                    <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight uppercase">
                        Max Marharit Store
                    </h1>
                </div>

                <Suspense
                    fallback={
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
                            {[1, 2, 3, 4].map((n) => (
                                <div
                                    key={n}
                                    className="bg-[#1A1A1E] border border-neutral-800 rounded-xl aspect-[975/1350] animate-pulse"
                                />
                            ))}
                        </div>
                    }
                >
                    <HomeCategories />
                </Suspense>
            </main>

            <Footer />
        </div>
    );
}