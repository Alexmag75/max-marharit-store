'use client';

import React, { useEffect, useState } from 'react';

interface SocialTechIconProps {
    label?: string;
    iconUrl?: string | null;
    size?: number;
}

export default function SocialTechIcon({
                                           label = 'Social',
                                           iconUrl,
                                           size = 40,
                                       }: SocialTechIconProps) {
    const [imgError, setImgError] = useState(false);
    const normalizedUrl = (iconUrl ?? '').trim();

    useEffect(() => {
        setImgError(false);
    }, [normalizedUrl]);

    if (!normalizedUrl || imgError) {
        return null;
    }

    return (
        <div
            style={{ width: size, height: size }}
            className="inline-flex items-center justify-center select-none shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5"
        >
            <img
                src={normalizedUrl}
                alt={label}
                onError={() => setImgError(true)}
                className="w-full h-full object-contain"
            />
        </div>
    );
}