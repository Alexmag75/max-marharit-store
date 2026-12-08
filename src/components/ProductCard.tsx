'use client';

import React from 'react';
import Link from 'next/link';

export interface ProductCardItem {
    id: number;
    slug: string;
    title: string;
    price: string;
    coverImage?: string | null;
    images: { url: string; order: number }[];
}

export default function ProductCard({ product }: { product: ProductCardItem }) {
    const coverUrl =
        product.coverImage ||
        (product.images.length > 0 ? product.images[0].url : '/images/placeholder-product.jpg');
    const hasPreview = Boolean(product.coverImage) || product.images.length > 0;

    return (
        <Link
            href={`/product/${product.slug}`}
            style={{ '--card-accent': 'var(--accent-color, #38BDF8)' } as React.CSSProperties}
            className="group block bg-[#1A1A1E] border border-neutral-800 hover:border-[var(--card-accent)] rounded-lg p-3.5 transition-[border-color,box-shadow] duration-200 ease-out hover:shadow-xl hover:shadow-black/50"
        >

            <div className="w-full aspect-[4/3] bg-[#242429] rounded-md overflow-hidden mb-4 relative flex items-center justify-center border border-neutral-800">
                {hasPreview ? (
                    <img
                        src={coverUrl}
                        alt={product.title}
                        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                ) : (
                    <span className="text-neutral-500 text-xs uppercase tracking-widest">
                No Preview
            </span>
                )}
            </div>

            <div className="flex items-start justify-between gap-3 px-1 pb-1">
                <h2 className="text-sm font-semibold text-white whitespace-normal break-words leading-snug">
                    {product.title}
                </h2>
                <span
                    style={{ color: 'var(--card-accent)' }}
                    className="text-sm font-bold shrink-0 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded"
                >
            {product.price}
        </span>
            </div>
            <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/25" />
        </Link>
    );
}