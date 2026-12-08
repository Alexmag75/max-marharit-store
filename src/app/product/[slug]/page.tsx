import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductGallery from '@/components/ProductGallery';
import StoreButtons from '@/components/StoreButtons';
import RichDescription from '@/components/RichDescription';

interface ProductPageProps {
    params: Promise<{ slug: string }>;
}

async function ProductDetailContent({ params }: ProductPageProps) {
    const { slug } = await params;

    const product = await prisma.product.findUnique({
        where: { slug },
        include: {
            category: true,
            images: { orderBy: { order: 'asc' } },
            storeLinks: { orderBy: { id: 'asc' } },
        },
    });
    if (!product) {
        notFound();
    }

    await prisma
        .$transaction([
            prisma.product.update({
                where: { id: product.id },
                data: { viewsCount: { increment: 1 } },
            }),
            prisma.productViewEvent.create({
                data: {
                    productId: product.id,
                    categoryId: product.categoryId,
                },
            }),
        ])
        .catch(() => null);

    const hasTechnicalSpecs = Boolean(
        product.fileFormat?.trim() || product.softwareVersion?.trim()
    );

    return (
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-10">
            <div>
                <Link
                    href={`/store/${product.category.slug}`}
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-400 hover:text-[var(--btn-color,#38BDF8)] transition-colors mb-3"
                >
                    <span>← Back to {product.category.title}</span>
                </Link>
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                    {product.title}
                </h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8">
                    <ProductGallery
                        images={product.images}
                        coverImage={product.coverImage}
                        title={product.title}
                    />
                </div>

                <aside className="lg:col-span-4 bg-[#1A1A1E] border border-neutral-800 rounded-xl p-6 flex flex-col gap-6">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
            <span className="text-xs uppercase tracking-widest text-neutral-400">
              Price
            </span>
                        <span style={{ color: 'var(--accent-color, #38BDF8)' }}
                              className="text-2xl font-extrabold">
              {product.price}
            </span>
                    </div>

                    {hasTechnicalSpecs && (
                        <div className="bg-[var(--bg-color,#121215)] border border-neutral-800/80 rounded-lg p-4 space-y-2.5 text-sm">
                            {product.fileFormat?.trim() && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-neutral-400">Format:</span>
                                    <span className="text-white font-medium text-right">
                    {product.fileFormat}
                </span>
                                </div>
                            )}
                            {product.softwareVersion?.trim() && (
                                <div className="flex justify-between gap-4">
                                    <span className="text-neutral-400">Software:</span>
                                    <span className="text-white font-medium text-right">
                    {product.softwareVersion}
                </span>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="pt-1">
                        <StoreButtons links={product.storeLinks} />
                    </div>
                </aside>
            </div>

            <section className="bg-[#1A1A1E] border border-neutral-800 rounded-xl p-6 sm:p-8 space-y-8">
                <div className="space-y-4">
                    <h2
                        style={{ color: 'var(--accent-color, #38BDF8)' }}
                        className="text-sm font-extrabold uppercase tracking-widest border-b border-neutral-800 pb-3"
                    >
                        Description
                    </h2>
                    <RichDescription content={product.description} />
                </div>

                {product.storeLinks.length > 0 && (
                    <div className="pt-6 border-t border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-neutral-400 font-bold">
                                Get this product
                            </p>
                            <p className="text-sm text-neutral-300 mt-0.5">
                                {product.title} —{' '}
                                <span
                                    style={{ color: 'var(--accent-color, #38BDF8)' }}
                                    className="font-bold"
                                >
                        {product.price}
                    </span>
                            </p>
                        </div>
                        <div className="sm:min-w-[280px]">
                            <StoreButtons links={product.storeLinks} />
                        </div>
                    </div>
                )}
            </section>
        </main>
    );
}

export default function ProductDetailPage({ params }: ProductPageProps) {
    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />

            <Suspense
                fallback={
                    <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 text-neutral-400 text-sm uppercase tracking-wider">
                        Loading product page...
                    </main>
                }
            >
                <ProductDetailContent params={params} />
            </Suspense>

            <Footer />
        </div>
    );
}