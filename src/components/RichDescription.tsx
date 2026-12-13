'use client';

import React from 'react';

function extractYouTubeId(url: string): string | null {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/,
        /youtu\.be\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    return null;
}

const URL_SPLIT_REGEX = /(https?:\/\/[^\s]+)/g;

const INLINE_FORMAT_REGEX =
    /(<span\s+data-fs="\d+"[^>]*>[\s\S]*?<\/span>|<span\s+class="(?:text-xl|text-lg|text-xs|text-\[11px\])"[^>]*>[\s\S]*?<\/span>|\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s]+)/g;

function getInlineSpanProps(px: number): {
    className: string;
    style: React.CSSProperties;
} {
    const safePx = Math.max(8, Math.min(120, Math.round(px)));
    if (safePx <= 12) {
        return { className: 'text-neutral-400', style: { fontSize: `${safePx}px` } };
    }
    if (safePx >= 28) {
        return {
            className: 'font-semibold',
            style: { fontSize: `${safePx}px`, lineHeight: 1.2 },
        };
    }
    if (safePx >= 18) {
        return {
            className: '',
            style: { fontSize: `${safePx}px`, lineHeight: 1.35 },
        };
    }
    return { className: '', style: { fontSize: `${safePx}px` } };
}

function renderInlineFormattedText(input: string, keyPrefix: string): React.ReactNode[] {
    const parts = input.split(INLINE_FORMAT_REGEX).filter(Boolean);

    return parts.map((part, idx) => {
        const key = `${keyPrefix}-${idx}`;

        const fsMatch = part.match(/^<span\s+data-fs="(\d+)"[^>]*>([\s\S]*?)<\/span>$/);
        if (fsMatch) {
            const px = Number(fsMatch[1]);
            const { className, style } = getInlineSpanProps(px);
            return (
                <span key={key} style={style} className={className}>
                    {renderInlineFormattedText(fsMatch[2], `${key}-fs`)}
                </span>
            );
        }

        const lgMatch = part.match(/^<span\s+class="text-lg"[^>]*>([\s\S]*?)<\/span>$/);
        if (lgMatch) {
            return (
                <span key={key} className="text-lg leading-snug">
                    {renderInlineFormattedText(lgMatch[1], `${key}-lg`)}
                </span>
            );
        }

        const xlMatch = part.match(/^<span\s+class="text-xl"[^>]*>([\s\S]*?)<\/span>$/);
        if (xlMatch) {
            return (
                <span key={key} className="text-xl font-semibold leading-snug">
                    {renderInlineFormattedText(xlMatch[1], `${key}-xl`)}
                </span>
            );
        }

        const smMatch = part.match(/^<span\s+class="text-xs"[^>]*>([\s\S]*?)<\/span>$/);
        if (smMatch) {
            return (
                <span key={key} className="text-xs text-neutral-400">
                    {renderInlineFormattedText(smMatch[1], `${key}-sm`)}
                </span>
            );
        }

        const xsMatch = part.match(/^<span\s+class="text-\[11px\]"[^>]*>([\s\S]*?)<\/span>$/);
        if (xsMatch) {
            return (
                <span key={key} className="text-[11px] text-neutral-400">
                    {renderInlineFormattedText(xsMatch[1], `${key}-xs`)}
                </span>
            );
        }

        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            const inner = part.slice(2, -2);
            return (
                <strong key={key} className="font-bold text-white">
                    {renderInlineFormattedText(inner, `${key}-b`)}
                </strong>
            );
        }

        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            const inner = part.slice(1, -1);
            return (
                <em key={key} className="italic">
                    {renderInlineFormattedText(inner, `${key}-i`)}
                </em>
            );
        }

        if (/^https?:\/\/[^\s]+$/i.test(part)) {
            return (
                <a
                    key={key}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--btn-color,#38BDF8)] underline hover:brightness-110 break-all"
                >
                    {part}
                </a>
            );
        }

        return <React.Fragment key={key}>{part}</React.Fragment>;
    });
}

function isEmptyDescriptionLine(line: string): boolean {
    return line.replace(/\u00A0/g, ' ').trim() === '';
}

function renderTextLinesWithSpacing(lines: string[], blockKey: string) {
    let start = 0;
    let end = lines.length - 1;
    while (start <= end && isEmptyDescriptionLine(lines[start])) start++;
    while (end >= start && isEmptyDescriptionLine(lines[end])) end--;

    if (start > end) return null;

    const trimmedLines = lines.slice(start, end + 1);
    const elements: React.ReactNode[] = [];
    let pendingExtraGap = false;

    trimmedLines.forEach((line, i) => {
        if (isEmptyDescriptionLine(line)) {
            pendingExtraGap = true;
            return;
        }

        const gapClass = pendingExtraGap ? 'mt-4' : 'mt-2.5';
        pendingExtraGap = false;

        elements.push(
            <div
                key={`${blockKey}-ln-${i}`}
                className={`${i === 0 ? '' : gapClass} leading-relaxed`}
            >
                {renderInlineFormattedText(line, `${blockKey}-r-${i}`)}
            </div>
        );
    });

    return elements;
}

export default function RichDescription({ content }: { content: string }) {
    const normalizedContent = content.replace(/\r\n/g, '\n');
    const lines = normalizedContent.split('\n');
    const blocks: Array<
        | { type: 'text'; lines: string[] }
        | { type: 'youtube'; videoId: string; rawUrl: string }
    > = [];

    let currentTextLines: string[] = [];

    const flushText = () => {
        if (currentTextLines.length > 0) {
            blocks.push({ type: 'text', lines: currentTextLines });
            currentTextLines = [];
        }
    };

    for (const line of lines) {
        const trimmed = line.trim();
        const ytId = extractYouTubeId(trimmed);

        if (ytId && /^https?:\/\/\S+$/i.test(trimmed)) {
            flushText();
            blocks.push({ type: 'youtube', videoId: ytId, rawUrl: trimmed });
            continue;
        }

        const parts = line.split(URL_SPLIT_REGEX);
        let foundInlineVideo = false;
        const lineTextFragments: string[] = [];

        for (const part of parts) {
            if (!part) continue;
            const inlineId = extractYouTubeId(part);
            if (inlineId) {
                if (lineTextFragments.length > 0) {
                    currentTextLines.push(lineTextFragments.join(''));
                    lineTextFragments.length = 0;
                }
                flushText();
                blocks.push({ type: 'youtube', videoId: inlineId, rawUrl: part });
                foundInlineVideo = true;
            } else {
                lineTextFragments.push(part);
            }
        }

        if (lineTextFragments.length > 0) {
            const combined = lineTextFragments.join('');
            if (foundInlineVideo) {
                if (combined.trim().length > 0) {
                    currentTextLines.push(combined.trim());
                }
            } else {
                currentTextLines.push(line);
            }
        }
    }

    flushText();

    return (
        <div className="space-y-4 text-neutral-300 text-sm sm:text-base leading-relaxed">
            {blocks.map((block, idx) => {
                if (block.type === 'youtube') {
                    return (
                        <div
                            key={`yt-${block.videoId}-${idx}`}
                            className="w-full max-w-4xl mx-auto my-6"
                        >
                            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-neutral-800 shadow-xl">
                                <iframe
                                    src={`https://www.youtube.com/embed/${block.videoId}`}
                                    title="YouTube video preview"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                    className="absolute inset-0 w-full h-full border-0"
                                />
                            </div>
                        </div>
                    );
                }

                const renderedLines = renderTextLinesWithSpacing(block.lines, `blk-${idx}`);
                if (!renderedLines) return null;

                return (
                    <div key={`txt-${idx}`} className="break-words">
                        {renderedLines}
                    </div>
                );
            })}
        </div>
    );
}