import React from 'react';

export const SOCIAL_PLATFORMS = [
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'artstation', label: 'ArtStation' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'telegram', label: 'Telegram' },
    { value: 'behance', label: 'Behance' },
    { value: 'x', label: 'X (Twitter)' },
    { value: 'custom', label: 'Своя картинка (URL / файл)' },
] as const;

interface SocialTechIconProps {
    platform: string;
    iconUrl?: string | null;
    size?: number;
}

export default function SocialTechIcon({
                                           platform,
                                           iconUrl,
                                           size = 54,
                                       }: SocialTechIconProps) {
    return (
        <div
            style={{ width: size, height: size }}
            className="relative inline-flex items-center justify-center select-none transition-transform duration-200 group-hover:-translate-y-0.5"
        >

            <svg
                viewBox="0 0 64 64"
                className="w-full h-full overflow-visible"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >

                <polygon
                    points="12,2 62,2 62,52 52,62 2,62 2,12"
                    fill="#141519"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="text-neutral-500 group-hover:text-white transition-colors"
                />

                <polygon
                    points="51,59 60,50 60,53.5 54.5,59"
                    style={{ fill: 'var(--btn-color, #38BDF8)' }}
                />
            </svg>

            <div className="absolute inset-0 flex items-center justify-center p-3 text-neutral-100 group-hover:text-white">
                {iconUrl ? (
                    <img
                        src={iconUrl}
                        alt={platform}
                        className="w-6 h-6 object-contain"
                    />
                ) : (
                    <PlatformGlyph platform={platform} />
                )}
            </div>
        </div>
    );
}

function PlatformGlyph({ platform }: { platform: string }) {
    switch (platform.toLowerCase()) {
        case 'linkedin':
            return (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                    <path d="M6.94 8.5H3.56V20h3.38V8.5zM5.25 3A1.97 1.97 0 0 0 3.25 5a1.97 1.97 0 0 0 2 2 1.97 1.97 0 0 0 2-2 1.97 1.97 0 0 0-2-2zM20.75 13.4c0-3.36-1.79-4.92-4.18-4.92-1.93 0-2.79 1.06-3.27 1.8V8.5H9.93c.04 1.02 0 11.5 0 11.5h3.37v-6.42c0-.34.02-.69.13-.93.27-.69.9-1.4 1.95-1.4 1.38 0 1.93 1.05 1.93 2.6V20h3.44v-6.6z" />
                </svg>
            );

        case 'youtube':
            return (
                <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
                    <path d="M21.58 7.19a2.51 2.51 0 0 0-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42a2.51 2.51 0 0 0-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81a2.51 2.51 0 0 0 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42a2.51 2.51 0 0 0 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z" />
                </svg>
            );

        case 'artstation':
            return (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                    <path d="M2 17.2l1.68 2.9c.34.58.96.9 1.63.9h10.22l-2.2-3.8H2zm19.72-.06c0-.37-.11-.73-.31-1.04L14.54 4.2a1.88 1.88 0 0 0-1.63-.94H9.69l10.2 17.66 1.56-2.7c.2-.33.27-.68.27-1.08zM11.63 14.3L7.86 7.77 4.09 14.3h7.54z" />
                </svg>
            );

        case 'instagram':
            return (
                <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
            );

        case 'telegram':
            return (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                    <path d="M20.66 3.72L2.93 10.55c-1.21.49-1.2 1.16-.22 1.46l4.55 1.42 10.53-6.64c.5-.3.95-.14.58.19l-8.53 7.7-.31 4.69c.46 0 .66-.21.92-.46l2.21-2.15 4.6 3.4c.85.47 1.46.23 1.67-.79l3.02-14.23c.31-1.24-.47-1.8-1.29-1.42z" />
                </svg>
            );

        case 'behance':
            return (
                <span className="font-heading text-sm font-bold tracking-tight">Bē</span>
            );

        case 'x':
            return (
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
                    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
                </svg>
            );

        default:
            return (
                <svg
                    viewBox="0 0 24 24"
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
            );
    }
}