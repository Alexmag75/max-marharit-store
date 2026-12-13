'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface AboutProjectItem {
    id: number;
    title: string | null;
    imageUrl: string;
    sortOrder: number;
}

export interface AboutPageData {
    title: string;
    bio: string;
    coverUrl: string;
    projectsLbl: string;
    portfolioLbl: string;
    portfolioUrl: string;
    projects: AboutProjectItem[];
}

export default function AboutView({ data }: { data: AboutPageData }) {
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const [canScroll, setCanScroll] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    const paragraphs = data.bio
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    const updateScrollState = () => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        const hasOverflow = maxScroll > 4;
        setCanScroll(hasOverflow);
        setCanScrollLeft(hasOverflow && el.scrollLeft > 4);
        setCanScrollRight(hasOverflow && el.scrollLeft < maxScroll - 4);
    };

    useEffect(() => {
        updateScrollState();
        window.addEventListener('resize', updateScrollState);
        return () => window.removeEventListener('resize', updateScrollState);
    }, [data.projects.length]);

    const scrollByStep = (direction: -1 | 1) => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const step = Math.max(320, el.clientWidth * 0.6);
        el.scrollBy({ left: direction * step, behavior: 'smooth' });
    };

    useEffect(() => {
        if (lightboxIndex === null) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightboxIndex(null);
            if (e.key === 'ArrowRight') {
                setLightboxIndex((prev) =>
                    prev === null ? null : (prev + 1) % data.projects.length
                );
            }
            if (e.key === 'ArrowLeft') {
                setLightboxIndex((prev) =>
                    prev === null
                        ? null
                        : (prev - 1 + data.projects.length) % data.projects.length
                );
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxIndex, data.projects.length]);

    const activeProject =
        lightboxIndex !== null && data.projects[lightboxIndex]
            ? data.projects[lightboxIndex]
            : null;

    return (
        <div className="w-full">
            <section className="relative w-full min-h-[460px] md:min-h-[540px] flex items-center overflow-hidden border-b border-neutral-800/80">
                {data.coverUrl && (
                    <img
                        src={data.coverUrl}
                        alt={data.title}
                        className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
                    />
                )}
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background:
                            'linear-gradient(90deg, rgba(13,13,15,0.94) 0%, rgba(13,13,15,0.78) 48%, rgba(13,13,15,0.25) 100%)',
                    }}
                />

                <div className="relative z-10 w-full max-w-6xl mx-auto px-6 py-14 md:py-20">
                    <div className="max-w-xl">
                        <h1 className="font-heading text-4xl sm:text-5xl font-bold uppercase tracking-wider text-white">
                            {data.title}
                        </h1>
                        <div
                            className="w-28 h-1 mt-3 mb-7 rounded-full"
                            style={{ backgroundColor: 'var(--btn-color, #38BDF8)' }}
                        />

                        <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-neutral-200 font-body">
                            {paragraphs.map((text, idx) => (
                                <p key={idx} className="whitespace-pre-line">
                                    {text}
                                </p>
                            ))}
                        </div>
                    </div>
                </div>
            </section>


            <section className="w-full bg-[#0D0D0F]/90 py-10 md:py-12">
                <div className="max-w-6xl mx-auto px-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-3">
                            <span
                                className="inline-block w-1.5 h-5 -skew-x-12"
                                style={{ backgroundColor: 'var(--btn-color, #38BDF8)' }}
                            />
                            <h2 className="font-heading text-base sm:text-lg font-bold uppercase tracking-widest text-white">
                                {data.projectsLbl}
                            </h2>
                        </div>

                        <a
                            href={data.portfolioUrl || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-neutral-300 hover:text-[var(--btn-color,#38BDF8)] transition-colors inline-flex items-center gap-1.5"
                        >
                            <span>{data.portfolioLbl}</span>
                            <span style={{ color: 'var(--btn-color, #38BDF8)' }}>&gt;</span>
                        </a>
                    </div>

                    {data.projects.length === 0 ? (
                        <div className="rounded-lg border border-neutral-800 bg-[#16161B] p-8 text-center text-sm text-neutral-400">
                            No works have been added for the preview yet. Please upload them in the ’About Me’ editor within the admin panel.
                        </div>
                    ) : (
                        <div className="relative">
                            {canScroll && canScrollLeft && (
                                <button
                                    type="button"
                                    onClick={() => scrollByStep(-1)}
                                    aria-label="Scroll left"
                                    className="btn-primary-custom absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-base font-bold shadow-lg cursor-pointer transition-transform hover:scale-105"
                                >
                                    ←
                                </button>
                            )}

                            <div
                                ref={scrollContainerRef}
                                onScroll={updateScrollState}
                                className="flex gap-4 overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden [scrollbar-width:none] [-ms-overflow-style:none]"
                            >
                                {data.projects.map((project, index) => (
                                    <button
                                        key={project.id}
                                        type="button"
                                        onClick={() => setLightboxIndex(index)}
                                        className="group relative shrink-0 w-[260px] sm:w-[280px] aspect-[16/10] rounded-lg overflow-hidden bg-[#18181D] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] transition-all cursor-pointer text-left"
                                    >
                                        <img
                                            src={project.imageUrl}
                                            alt={project.title || `Project ${index + 1}`}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                        {project.title && (
                                            <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 py-2 text-xs text-white truncate">
                                                {project.title}
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>

                            {canScroll && canScrollRight && (
                                <button
                                    type="button"
                                    onClick={() => scrollByStep(1)}
                                    aria-label="Scroll right"
                                    className="btn-primary-custom absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-base font-bold shadow-lg cursor-pointer transition-transform hover:scale-105"
                                >
                                    →
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </section>

            {activeProject && lightboxIndex !== null && (
                <div
                    onClick={() => setLightboxIndex(null)}
                    className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xs flex flex-col justify-between p-2 sm:p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full flex items-center justify-end shrink-0 z-20"
                    >
                        <button
                            type="button"
                            onClick={() => setLightboxIndex(null)}
                            aria-label="Закрыть"
                            className="px-3 py-1.5 rounded bg-[#1F1F26]/90 border border-neutral-700 text-xs font-semibold text-white hover:border-[var(--btn-color,#38BDF8)] cursor-pointer"
                        >
                            ✕ Close (Esc)
                        </button>
                    </div>

                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative flex-1 min-h-0 w-full flex items-center justify-center my-1"
                    >
                        {data.projects.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setLightboxIndex(
                                        (lightboxIndex - 1 + data.projects.length) % data.projects.length
                                    )
                                }
                                aria-label="Previous image"
                                className="btn-primary-custom absolute left-2 sm:left-4 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-lg font-bold shadow-lg cursor-pointer"
                            >
                                ‹
                            </button>
                        )}

                        <img
                            src={activeProject.imageUrl}
                            alt={activeProject.title || `Project ${lightboxIndex + 1}`}
                            className="max-w-full max-h-full w-auto h-auto object-contain rounded-md shadow-2xl"
                        />

                        {data.projects.length > 1 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setLightboxIndex((lightboxIndex + 1) % data.projects.length)
                                }
                                aria-label="Next image"
                                className="btn-primary-custom absolute right-2 sm:right-4 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-lg font-bold shadow-lg cursor-pointer"
                            >
                                ›
                            </button>
                        )}
                    </div>

                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="shrink-0 flex items-center justify-center gap-4 text-xs text-neutral-300 pt-1"
                    >
                        {activeProject.title && <span>{activeProject.title}</span>}
                        <span className="text-neutral-500">
                            {lightboxIndex + 1} / {data.projects.length}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}