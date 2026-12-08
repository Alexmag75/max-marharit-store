'use client';

import React, { useState } from 'react';

export interface FaqItem {
    id: string;
    question: string;
    answer: string;
}

function parseFaqContent(rawContent: string): FaqItem[] {
    const blocks = rawContent
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean);

    const items: FaqItem[] = [];

    blocks.forEach((block, index) => {
        const lines = block
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);

        if (lines.length === 0) return;

        const firstLine = lines[0];
        const qMatch = firstLine.match(/^(?:В|Вопрос|Q)\s*[:\-–—]\s*(.+)$/i);

        if (qMatch) {
            const question = qMatch[1].trim();
            const restText = lines
                .slice(1)
                .join('\n')
                .replace(/^(?:О|Ответ|A)\s*[:\-–—]\s*/i, '')
                .trim();
            items.push({
                id: `faq-${index}`,
                question,
                answer: restText || 'The answer is being clarified.',
            });
        } else {
            items.push({
                id: `faq-${index}`,
                question: firstLine,
                answer: lines.slice(1).join('\n') || 'The answer is being clarified.',
            });
        }
    });

    return items;
}

export default function FaqAccordion({ rawContent }: { rawContent: string }) {
    const items = parseFaqContent(rawContent);
    const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

    const handleToggle = (id: string) => {
        setOpenId((prev) => (prev === id ? null : id));
    };

    if (items.length === 0) {
        return (
            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 text-neutral-400 text-sm">
                No questions have been added yet.
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {items.map((item) => {
                const isOpen = openId === item.id;
                return (
                    <div
                        key={item.id}
                        className={`bg-[#1A1A1E] border rounded-lg transition-colors ${
                            isOpen ? 'border-[var(--btn-color,#38BDF8)]/60' : 'border-neutral-800 hover:border-neutral-700'
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() => handleToggle(item.id)}
                            aria-expanded={isOpen}
                            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
              <span className="font-semibold text-sm sm:text-base text-white">
                {item.question}
              </span>
                            <span
                                className={`text-[var(--btn-color,#38BDF8)] text-xl leading-none font-bold shrink-0 transition-transform duration-200 ${
                                    isOpen ? 'rotate-45' : ''
                                }`}
                            >
                +
              </span>
                        </button>

                        {isOpen && (
                            <div className="px-5 pb-5 pt-1 text-sm text-neutral-300 leading-relaxed whitespace-pre-line border-t border-neutral-800/70">
                                {item.answer}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}