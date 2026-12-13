'use client';

import React, { useEffect, useRef, useState } from 'react';

interface RichDescriptionEditorProps {
    value: string;
    onChange: (nextMarkup: string) => void;
    placeholder?: string;
}

const FONT_SIZE_PRESETS = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];
const MIN_FONT_PX = 8;
const MAX_FONT_PX = 120;

function clampFontSize(px: number): number {
    return Math.max(MIN_FONT_PX, Math.min(MAX_FONT_PX, Math.round(px)));
}

function getStyleForPx(px: number): {
    className: string;
    lineHeight?: string;
} {
    if (px <= 12) {
        return { className: 'text-neutral-400' };
    }
    if (px >= 28) {
        return { className: 'font-semibold', lineHeight: '1.2' };
    }
    if (px >= 18) {
        return { className: '', lineHeight: '1.35' };
    }
    return { className: '' };
}

function buildSpanStyle(px: number, lineHeight?: string): string {
    const lhPart = lineHeight ? ` line-height: ${lineHeight};` : '';
    return `font-size: ${px}px;${lhPart}`;
}

function getPxFromSpan(el: HTMLElement): number | null {
    const attr = el.getAttribute('data-fs');
    if (attr) {
        const parsed = Number(attr);
        if (!Number.isNaN(parsed) && parsed >= MIN_FONT_PX && parsed <= MAX_FONT_PX) {
            return parsed;
        }
    }

    if (el.classList.contains('text-[11px]') || el.classList.contains('text-xs')) return 12;
    if (el.classList.contains('text-lg')) return 18;
    if (el.classList.contains('text-xl')) return 20;

    return null;
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function markupToEditorHtml(raw: string): string {
    if (!raw) return '';

    const normalized = raw.replace(/\r\n/g, '\n');
    const tokenRegex =
        /(<span\s+data-fs="\d+"[^>]*>[\s\S]*?<\/span>|<span\s+class="(?:text-xl|text-lg|text-xs|text-\[11px\])"[^>]*>[\s\S]*?<\/span>|\*\*[^*]+\*\*|\*[^*]+\*)/g;

    const convertInline = (text: string): string => {
        return text
            .split(tokenRegex)
            .filter(Boolean)
            .map((part) => {
                const fsMatch = part.match(/^<span\s+data-fs="(\d+)"[^>]*>([\s\S]*?)<\/span>$/);
                if (fsMatch) {
                    const px = clampFontSize(Number(fsMatch[1]));
                    const { className, lineHeight } = getStyleForPx(px);
                    const styleAttr = buildSpanStyle(px, lineHeight);
                    return `<span data-fs="${px}" style="${styleAttr}" class="${className}">${convertInline(fsMatch[2])}</span>`;
                }

                const legacyMatch = part.match(
                    /^<span\s+class="(text-xl|text-lg|text-xs|text-[11px])"[^>]*>([\s\S]*?)<\/span>$/
                );
                if (legacyMatch) {
                    const cls = legacyMatch[1];
                    const px = cls === 'text-xl' ? 20 : cls === 'text-lg' ? 18 : 12;
                    const { className, lineHeight } = getStyleForPx(px);
                    const styleAttr = buildSpanStyle(px, lineHeight);
                    return `<span data-fs="${px}" style="${styleAttr}" class="${className}">${convertInline(legacyMatch[2])}</span>`;
                }

                if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                    return `<strong>${convertInline(part.slice(2, -2))}</strong>`;
                }

                if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                    return `<em>${convertInline(part.slice(1, -1))}</em>`;
                }

                return escapeHtml(part);
            })
            .join('');
    };

    return normalized
        .split('\n')
        .map((line) => convertInline(line))
        .join('<br>');
}

function editorHtmlToMarkup(root: HTMLElement): string {
    const serializeNode = (node: Node): string => {
        if (node.nodeType === Node.TEXT_NODE) {
            return node.textContent || '';
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            return '';
        }

        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();

        if (tag === 'br') {
            return '\n';
        }

        const inner = Array.from(el.childNodes).map(serializeNode).join('');

        if (tag === 'strong' || tag === 'b') {
            return inner ? `**${inner}**` : '';
        }

        if (tag === 'em' || tag === 'i') {
            return inner ? `*${inner}*` : '';
        }

        if (tag === 'span') {
            const px = getPxFromSpan(el);
            if (px && inner) {
                return `<span data-fs="${px}">${inner}</span>`;
            }
            return inner;
        }

        if (tag === 'div' || tag === 'p') {
            return `\n${inner}`;
        }

        return inner;
    };

    const raw = Array.from(root.childNodes).map(serializeNode).join('');
    return raw.replace(/^\n+/, '').replace(/\u00A0/g, ' ');
}

export default function RichDescriptionEditor({
                                                  value,
                                                  onChange,
                                                  placeholder = 'Detailed product description, package contents, and specifications...',
                                              }: RichDescriptionEditorProps) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const lastSyncedValueRef = useRef<string | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const [fontSizeInput, setFontSizeInput] = useState<string>('');

    useEffect(() => {
        const el = editorRef.current;
        if (!el) return;
        if (lastSyncedValueRef.current === value) return;

        el.innerHTML = markupToEditorHtml(value);
        lastSyncedValueRef.current = value;
    }, [value]);

    const saveSelectionRange = () => {
        const el = editorRef.current;
        const selection = window.getSelection();
        if (!el || !selection || selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        if (el.contains(range.commonAncestorContainer)) {
            savedRangeRef.current = range.cloneRange();

            const containerEl =
                range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
                    ? (range.commonAncestorContainer as HTMLElement)
                    : range.commonAncestorContainer.parentElement;
            const sizedSpan = containerEl?.closest<HTMLElement>('span[data-fs]');
            if (sizedSpan && el.contains(sizedSpan)) {
                const px = getPxFromSpan(sizedSpan);
                setFontSizeInput(px ? String(px) : '');
            } else {
                setFontSizeInput('');
            }
        }
    };

    const syncToParent = () => {
        const el = editorRef.current;
        if (!el) return;
        const nextMarkup = editorHtmlToMarkup(el);
        lastSyncedValueRef.current = nextMarkup;
        onChange(nextMarkup);
        saveSelectionRange();
    };

    const applyInlineCommand = (type: 'bold' | 'italic') => {
        const el = editorRef.current;
        if (!el) return;
        el.focus();

        if (savedRangeRef.current) {
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(savedRangeRef.current);
        }

        document.execCommand(type === 'bold' ? 'bold' : 'italic');
        syncToParent();
    };

    const applyFontSizePx = (rawInput: string) => {
        const cleaned = rawInput.replace(/[^\d]/g, '');
        const el = editorRef.current;
        if (!el) return;
        el.focus();

        const selection = window.getSelection();
        if (!selection) return;

        let range: Range | null = null;
        if (savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
            range = savedRangeRef.current.cloneRange();
        } else if (selection.rangeCount > 0) {
            const currentRange = selection.getRangeAt(0);
            if (el.contains(currentRange.commonAncestorContainer)) {
                range = currentRange.cloneRange();
            }
        }

        if (!range) return;

        const containerEl =
            range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
                ? (range.commonAncestorContainer as HTMLElement)
                : range.commonAncestorContainer.parentElement;
        const existingSpan = containerEl?.closest<HTMLElement>('span[data-fs]');

        if (!cleaned) {
            setFontSizeInput('');
            if (existingSpan && el.contains(existingSpan)) {
                const parent = existingSpan.parentNode;
                if (parent) {
                    while (existingSpan.firstChild) {
                        parent.insertBefore(existingSpan.firstChild, existingSpan);
                    }
                    parent.removeChild(existingSpan);
                }
            }
            syncToParent();
            return;
        }

        const targetPx = clampFontSize(Number(cleaned));
        setFontSizeInput(String(targetPx));
        const { className, lineHeight } = getStyleForPx(targetPx);

        if (existingSpan && el.contains(existingSpan)) {
            existingSpan.setAttribute('data-fs', String(targetPx));
            existingSpan.style.fontSize = `${targetPx}px`;
            existingSpan.style.lineHeight = lineHeight || '';
            existingSpan.className = className;
            syncToParent();
            return;
        }

        const span = document.createElement('span');
        span.setAttribute('data-fs', String(targetPx));
        span.style.fontSize = `${targetPx}px`;
        if (lineHeight) {
            span.style.lineHeight = lineHeight;
        }
        span.className = className;

        if (range.collapsed) {
            span.textContent = 'текст';
            range.insertNode(span);
        } else {
            const extracted = range.extractContents();
            span.appendChild(extracted);
            range.insertNode(span);
        }

        const afterRange = document.createRange();
        afterRange.setStartAfter(span);
        afterRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(afterRange);
        savedRangeRef.current = afterRange.cloneRange();

        syncToParent();
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
        e.preventDefault();
        const plainText = e.clipboardData.getData('text/plain');
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !editorRef.current) return;

        const range = selection.getRangeAt(0);
        if (!editorRef.current.contains(range.commonAncestorContainer)) return;

        range.deleteContents();
        const textNode = document.createTextNode(plainText);
        range.insertNode(textNode);

        const nextRange = document.createRange();
        nextRange.setStartAfter(textNode);
        nextRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(nextRange);
        savedRangeRef.current = nextRange.cloneRange();

        syncToParent();
    };

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs uppercase tracking-wider text-neutral-400">
                    Description *
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            applyInlineCommand('bold');
                        }}
                        className="px-2.5 py-1 rounded bg-[#121215] hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-white cursor-pointer"
                        title="Bold text"
                    >
                        B
                    </button>
                    <button
                        type="button"
                        onMouseDown={(e) => {
                            e.preventDefault();
                            applyInlineCommand('italic');
                        }}
                        className="px-2.5 py-1 rounded bg-[#121215] hover:bg-neutral-800 border border-neutral-700 text-xs italic text-white cursor-pointer"
                        title="Italics"
                    >
                        I
                    </button>

                    <div className="flex items-center bg-[#121215] border border-neutral-700 focus-within:border-[var(--btn-color,#38BDF8)] rounded overflow-hidden">
                        <input
                            type="text"
                            inputMode="numeric"
                            list="rich-editor-font-sizes"
                            value={fontSizeInput}
                            onChange={(e) => {
                                const val = e.target.value;
                                setFontSizeInput(val);
                                if (FONT_SIZE_PRESETS.includes(Number(val))) {
                                    applyFontSizePx(val);
                                }
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    applyFontSizePx(fontSizeInput);
                                }
                            }}
                            onBlur={() => {
                                if (fontSizeInput !== '') {
                                    applyFontSizePx(fontSizeInput);
                                }
                            }}
                            placeholder="px"
                            aria-label="Font size in pixels"
                            title="Select a font size in px"
                            className="w-16 bg-transparent px-2 py-1 text-xs text-neutral-200 placeholder-neutral-500 outline-none"
                        />
                        {fontSizeInput && (
                            <button
                                type="button"
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    applyFontSizePx('');
                                }}
                                title="Reset size to normal"
                                className="px-1.5 py-1 text-[11px] text-neutral-400 hover:text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                        <datalist id="rich-editor-font-sizes">
                            {FONT_SIZE_PRESETS.map((px) => (
                                <option key={px} value={String(px)} />
                            ))}
                        </datalist>
                    </div>
                </div>
            </div>

            <div className="relative">
                {!value && (
                    <div className="pointer-events-none absolute top-2.5 left-3.5 text-sm text-neutral-500">
                        {placeholder}
                    </div>
                )}
                <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={syncToParent}
                    onBlur={syncToParent}
                    onKeyUp={saveSelectionRange}
                    onMouseUp={saveSelectionRange}
                    onPaste={handlePaste}
                    className="min-h-[120px] w-full bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm leading-relaxed text-neutral-200 outline-none whitespace-pre-wrap break-words"
                />
            </div>
        </div>
    );
}