'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface CategoryCard3DProps {
    slug: string;
    title: string;
    productsCount: number;
    imageUrl?: string;
}

export default function CategoryCard3D({
                                           slug,
                                           title,
                                           productsCount,
                                           imageUrl,
                                       }: CategoryCard3DProps) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <Link
            href={`/store/${slug}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
                borderColor: isHovered ? 'var(--btn-color, #38BDF8)' : '#262626',
            }}
            className="group relative w-full aspect-[975/1350] bg-[#1A1A1E] border rounded-xl overflow-hidden flex flex-col justify-end p-6 sm:p-8 shadow-xl transition-colors duration-300 block"
        >

            {imageUrl && (
                <img
                    src={imageUrl}
                    alt={title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10 group-hover:from-black/80 transition-colors duration-300" />

            <div className="relative z-10 flex items-end justify-between gap-4">
                <div>
                    <h2
                        style={{
                            color: isHovered ? 'var(--btn-color, #38BDF8)' : '#FFFFFF',
                        }}
                        className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-wider transition-colors"
                    >
                        {title}
                    </h2>
                    <p className="text-xs uppercase tracking-widest text-neutral-300 mt-1.5">
                        {productsCount} {productsCount === 1 ? 'item' : 'items'}
                    </p>
                </div>

                <span
                    style={
                        isHovered
                            ? {
                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                color: 'var(--btn-text-color, #FFFFFF)',
                                borderColor: 'var(--btn-color, #38BDF8)',
                            }
                            : undefined
                    }
                    className="w-10 h-10 rounded-full bg-black/65 text-white border border-neutral-700 flex items-center justify-center text-base font-bold transition-all duration-300 shrink-0"
                >
                    →
                </span>
            </div>
        </Link>
    );
}