'use client';

import React from 'react';

export interface StoreLinkItem {
    id: number;
    storeName: string;
    licenseType?: string | null;
    buttonLabel?: string | null;
    url: string;
}

export default function StoreButtons({ links }: { links: StoreLinkItem[] }) {
    if (!links || links.length === 0) {
        return (
            <div className="text-sm text-neutral-500 italic">
                Links for purchase have not been added yet.
            </div>
        );
    }

    const handleStoreClick = (linkId: number) => {
        fetch(`/api/store-links/${linkId}/click`, {
            method: 'POST',
            keepalive: true,
        }).catch(() => null);
    };

    return (
        <div className="flex flex-col gap-3">
            {links.map((link) => {
                const baseText = link.buttonLabel?.trim() || `Buy on ${link.storeName}`;
                const licenseText = link.licenseType?.trim();

                return (
                    <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleStoreClick(link.id)}
                        style={{
                            backgroundColor: 'var(--btn-color, #3B9EE8)',
                            color: 'var(--btn-text-color, #FFFFFF)',
                        }}
                        className="w-full py-3.5 px-5 rounded-md font-bold text-sm uppercase tracking-wider flex items-center justify-between gap-3 transition-all hover:brightness-110 shadow-lg"
                    >
                        <span className="flex flex-col text-left leading-tight">
                            <span>{baseText}</span>
                            {licenseText && (
                                <span className="text-[11px] font-semibold normal-case tracking-normal mt-0.5 opacity-85">
                                    License: {licenseText}
                                </span>
                            )}
                        </span>

                        <svg
                            className="w-4 h-4 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.2}
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                            />
                        </svg>
                    </a>
                );
            })}
        </div>
    );
}