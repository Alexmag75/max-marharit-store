import React from 'react';
import Link from 'next/link';

export interface HomeCategoryCard {
    id: number;
    slug: string;
    title: string;
    coverUrl: string | null;
}

export default function HomeCategoriesGrid({
                                               categories,
                                           }: {
    categories: HomeCategoryCard[];
}) {
    const visibleCategories = categories.slice(0, 4);

    if (visibleCategories.length === 0) {
        return null;
    }

    return (
        <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {visibleCategories.map((cat) => (
                    <Link
                        key={cat.id}
                        href={`/store/${cat.slug}`}
                        className="group relative aspect-[975/1350] w-full overflow-hidden rounded-lg bg-[#1A1A1E] border border-neutral-800/80 block"
                    >
                        {cat.coverUrl ? (
                            <img
                                src={cat.coverUrl}
                                alt={cat.title}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-neutral-500 text-sm">
                                {cat.title}
                            </div>
                        )}

                        <div
                            className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end justify-between"
                        >
                            <div>
                                <div
                                    className="h-0.5 w-8 mb-2 transition-all duration-300 group-hover:w-14"
                                    style={{ backgroundColor: 'var(--accent-color)' }}
                                />
                                <h2 className="font-heading text-2xl uppercase tracking-wider text-white">
                                    {cat.title}
                                </h2>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}