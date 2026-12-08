'use client';

import React, { useState } from 'react';
import SocialTechIcon from '@/components/SocialTechIcon';

export interface ContactSocialItem {
    id: number;
    platform: string;
    label: string | null;
    url: string;
    iconUrl: string | null;
    sortOrder: number;
}

export interface ContactPageData {
    title: string;
    emailLabel: string;
    email: string;
    socialLabel: string;
    socials: ContactSocialItem[];
}

export default function ContactView({ data }: { data: ContactPageData }) {
    const [copied, setCopied] = useState(false);

    const handleCopyEmail = async () => {
        try {
            await navigator.clipboard.writeText(data.email);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {

        }
    };

    return (
        <section className="w-full max-w-5xl mx-auto px-6 py-16 md:py-24">

            <div className="flex flex-col items-center text-center mb-16 md:mb-20">
                <h1 className="font-heading text-4xl sm:text-5xl font-bold uppercase tracking-wider text-white">
                    {data.title}
                </h1>
                <div
                    className="w-40 h-[2px] mt-3"
                    style={{ backgroundColor: 'var(--btn-color, #38BDF8)' }}
                />
            </div>

            <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-12 md:gap-8 px-2 sm:px-8">

                <div className="flex flex-col items-center text-center">
                    <h2 className="font-heading text-sm sm:text-base font-bold uppercase tracking-widest text-white mb-5">
                        {data.emailLabel}
                    </h2>

                    <div className="flex items-center gap-2.5">
                        <a
                            href={`mailto:${data.email}`}
                            className="text-sm sm:text-base text-neutral-200 hover:text-[var(--btn-color,#38BDF8)] transition-colors"
                        >
                            {data.email}
                        </a>

                        <button
                            type="button"
                            onClick={handleCopyEmail}
                            title="Copy email"
                            className="px-2 py-0.5 rounded bg-[#1A1A20] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] text-[11px] text-neutral-400 hover:text-white transition-colors cursor-pointer"
                        >
                            {copied ? '✓' : 'Copy'}
                        </button>
                    </div>
                </div>

                <div className="flex flex-col items-center text-center">
                    <h2 className="font-heading text-sm sm:text-base font-bold uppercase tracking-widest text-white mb-5">
                        {data.socialLabel}
                    </h2>

                    <div className="flex flex-wrap items-center justify-center gap-3.5">
                        {data.socials.map((item) => (
                            <a
                                key={item.id}
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={item.label || item.platform}
                                title={item.label || item.platform}
                                className="group inline-flex"
                            >
                                <SocialTechIcon
                                    platform={item.platform}
                                    iconUrl={item.iconUrl}
                                    size={54}
                                />
                            </a>
                        ))}
                    </div>
                </div>
            </div>


            <div className="w-full h-px bg-neutral-800/80 mt-16 md:mt-20" />
        </section>
    );
}