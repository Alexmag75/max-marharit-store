'use client';

import React, { useEffect, useState } from 'react';

export interface GalleryImage {
    id: number;
    url: string;
    order: number;
}

interface ProductGalleryProps {
    images: GalleryImage[];
    title: string;
    coverImage?: string | null;
}

export default function ProductGallery({ images, title, coverImage }: ProductGalleryProps) {
    const visibleImages = coverImage
        ? images.filter((img) => img.url !== coverImage)
        : images;

    const [activeIndex, setActiveIndex] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [hoveredControl, setHoveredControl] = useState<'prev' | 'next' | 'expand' | null>(null);
    const [hoveredLightboxControl, setHoveredLightboxControl] = useState<
        'prev' | 'next' | 'collapse' | null
    >(null);

    const hasImages = visibleImages.length > 0;
    const activeImage = hasImages ? visibleImages[activeIndex] ?? visibleImages[0] : null;

    const goPrev = () => {
        if (!hasImages) return;
        setActiveIndex((prev) => (prev === 0 ? visibleImages.length - 1 : prev - 1));
    };

    const goNext = () => {
        if (!hasImages) return;
        setActiveIndex((prev) => (prev === visibleImages.length - 1 ? 0 : prev + 1));
    };

    useEffect(() => {
        if (!isLightboxOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsLightboxOpen(false);
            } else if (e.key === 'ArrowLeft') {
                goPrev();
            } else if (e.key === 'ArrowRight') {
                goNext();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isLightboxOpen, visibleImages.length]);

    if (!hasImages || !activeImage) {
        return (
            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-xl aspect-[16/10] flex items-center justify-center text-neutral-500 text-sm uppercase tracking-wider">
                No images available
            </div>
        );
    }

    return (
        <>
            <div className="space-y-3">

                <div
                    onClick={() => setIsLightboxOpen(true)}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    style={{
                        borderColor: isHovered
                            ? 'var(--btn-color, #38BDF8)'
                            : '#262626',
                    }}
                    className="group relative bg-[#1A1A1E] border rounded-xl overflow-hidden aspect-[16/10] cursor-zoom-in transition-colors"
                >
                    <img
                        src={activeImage.url}
                        alt={`${title} — фото ${activeIndex + 1}`}
                        className="w-full h-full object-contain bg-[#0D0D0F]"
                    />


                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsLightboxOpen(true);
                        }}
                        onMouseEnter={() => setHoveredControl('expand')}
                        onMouseLeave={() => setHoveredControl(null)}
                        style={
                            hoveredControl === 'expand'
                                ? {
                                    backgroundColor: 'var(--btn-color, #38BDF8)',
                                    color: 'var(--btn-text-color, #FFFFFF)',
                                    borderColor: 'var(--btn-color, #38BDF8)',
                                }
                                : undefined
                        }
                        aria-label="Expand to full screen"
                        title="Full screen"
                        className="absolute bottom-3 right-3 p-2.5 rounded-lg bg-black/75 text-white border border-neutral-700 transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="15 3 21 3 21 9" />
                            <polyline points="9 21 3 21 3 15" />
                            <line x1="21" y1="3" x2="14" y2="10" />
                            <line x1="3" y1="21" x2="10" y2="14" />
                        </svg>
                    </button>

                    {visibleImages.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    goPrev();
                                }}
                                onMouseEnter={() => setHoveredControl('prev')}
                                onMouseLeave={() => setHoveredControl(null)}
                                style={
                                    hoveredControl === 'prev'
                                        ? {
                                            backgroundColor: 'var(--btn-color, #38BDF8)',
                                            color: 'var(--btn-text-color, #FFFFFF)',
                                            borderColor: 'var(--btn-color, #38BDF8)',
                                        }
                                        : undefined
                                }
                                aria-label="Previous photo"
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 text-white border border-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                ←
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    goNext();
                                }}
                                onMouseEnter={() => setHoveredControl('next')}
                                onMouseLeave={() => setHoveredControl(null)}
                                style={
                                    hoveredControl === 'next'
                                        ? {
                                            backgroundColor: 'var(--btn-color, #38BDF8)',
                                            color: 'var(--btn-text-color, #FFFFFF)',
                                            borderColor: 'var(--btn-color, #38BDF8)',
                                        }
                                        : undefined
                                }
                                aria-label="Next photo"
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 text-white border border-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                →
                            </button>
                        </>
                    )}
                </div>

                {visibleImages.length > 1 && (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                        {visibleImages.map((img, idx) => {
                            const isSelected = idx === activeIndex;
                            return (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => setActiveIndex(idx)}
                                    style={
                                        isSelected
                                            ? {
                                                borderColor: 'var(--accent-color, #38BDF8)',
                                                boxShadow:
                                                    '0 0 0 2px color-mix(in srgb, var(--accent-color, #38BDF8) 35%, transparent)',
                                            }
                                            : undefined
                                    }
                                    className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-lg overflow-hidden shrink-0 border transition-all cursor-pointer ${
                                        isSelected
                                            ? ''
                                            : 'border-neutral-800 opacity-65 hover:opacity-100'
                                    }`}
                                >
                                    <img
                                        src={img.url}
                                        alt={`Miniature ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                    />
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {isLightboxOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-3 sm:p-6 select-none"
                    onClick={() => setIsLightboxOpen(false)}
                >
                    <div
                        className="flex items-center justify-between text-xs uppercase tracking-widest text-neutral-300 px-1"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span>
                            {title} —{' '}
                            <strong style={{ color: 'var(--accent-color, #38BDF8)' }}>
                                {activeIndex + 1}
                            </strong>{' '}
                            / {visibleImages.length}
                        </span>m
                        <span className="hidden sm:inline text-neutral-500">
                            ← / → for switching · Esc for exit
                        </span>
                    </div>


                    <div
                        className="relative flex-1 min-h-0 flex items-center justify-center my-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <img
                            src={activeImage.url}
                            alt={`${title} — full-screen view ${activeIndex + 1}`}
                            className="w-full h-full max-w-[96vw] max-h-[78vh] object-contain"
                        />

                        {visibleImages.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goPrev();
                                    }}
                                    onMouseEnter={() => setHoveredLightboxControl('prev')}
                                    onMouseLeave={() => setHoveredLightboxControl(null)}
                                    style={
                                        hoveredLightboxControl === 'prev'
                                            ? {
                                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                                color: 'var(--btn-text-color, #FFFFFF)',
                                                borderColor: 'var(--btn-color, #38BDF8)',
                                            }
                                            : undefined
                                    }
                                    aria-label="Previous photo"
                                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-neutral-900/85 text-white border border-neutral-700 flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                                >
                                    ←
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goNext();
                                    }}
                                    onMouseEnter={() => setHoveredLightboxControl('next')}
                                    onMouseLeave={() => setHoveredLightboxControl(null)}
                                    style={
                                        hoveredLightboxControl === 'next'
                                            ? {
                                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                                color: 'var(--btn-text-color, #FFFFFF)',
                                                borderColor: 'var(--btn-color, #38BDF8)',
                                            }
                                            : undefined
                                    }
                                    aria-label="Next photo"
                                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-neutral-900/85 text-white border border-neutral-700 flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                                >
                                    →
                                </button>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsLightboxOpen(false);
                        }}
                        onMouseEnter={() => setHoveredLightboxControl('collapse')}
                        onMouseLeave={() => setHoveredLightboxControl(null)}
                        style={
                            hoveredLightboxControl === 'collapse'
                                ? {
                                    backgroundColor: 'var(--btn-color, #38BDF8)',
                                    color: 'var(--btn-text-color, #FFFFFF)',
                                    borderColor: 'var(--btn-color, #38BDF8)',
                                }
                                : undefined
                        }
                        aria-label="Exit full-screen mode"
                        title="Collapse (Esc)"
                        className="fixed bottom-5 right-5 z-50 p-3 rounded-xl bg-neutral-900/95 text-white border border-neutral-700 shadow-lg transition-colors cursor-pointer"
                    >
                        <svg
                            className="w-5 h-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="4 14 10 14 10 20" />
                            <polyline points="20 10 14 10 14 4" />
                            <line x1="14" y1="10" x2="21" y2="3" />
                            <line x1="3" y1="21" x2="10" y2="14" />
                        </svg>
                    </button>


                    {visibleImages.length > 1 && (
                        <div
                            className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto py-1 pr-16"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {visibleImages.map((img, idx) => {
                                const isSelected = idx === activeIndex;
                                return (
                                    <button
                                        key={img.id}
                                        type="button"
                                        onClick={() => setActiveIndex(idx)}
                                        style={
                                            isSelected
                                                ? {
                                                    borderColor: 'var(--accent-color, #38BDF8)',
                                                    boxShadow:
                                                        '0 0 0 2px color-mix(in srgb, var(--accent-color, #38BDF8) 40%, transparent)',
                                                }
                                                : undefined
                                        }
                                        className={`relative w-16 h-12 sm:w-20 sm:h-14 rounded-md overflow-hidden shrink-0 border transition-all cursor-pointer ${
                                            isSelected
                                                ? 'scale-105'
                                                : 'border-neutral-800 opacity-55 hover:opacity-100'
                                        }`}
                                    >
                                        <img
                                            src={img.url}
                                            alt={`Miniature ${idx + 1}`}
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}