import Link from 'next/link';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import SocialTechIcon from '@/components/SocialTechIcon';

export interface FooterLinkItem {
    key: string;
    platform: string;
    label: string;
    url: string;
    iconUrl: string | null;
    source: 'contact' | 'about';
}

const PLATFORM_LABELS: Record<string, string> = {
    linkedin: 'LinkedIn',
    youtube: 'YouTube',
    artstation: 'ArtStation',
    instagram: 'Instagram',
};

const FALLBACK_LINKS: FooterLinkItem[] = [
    {
        key: 'fallback-artstation',
        platform: 'artstation',
        label: 'ArtStation',
        url: 'https://www.artstation.com/',
        iconUrl: null,
        source: 'about',
    },
    {
        key: 'fallback-gumroad',
        platform: 'gumroad',
        label: 'Gumroad',
        url: 'https://gumroad.com',
        iconUrl: null,
        source: 'contact',
    },
    {
        key: 'fallback-instagram',
        platform: 'instagram',
        label: 'Instagram',
        url: 'https://instagram.com',
        iconUrl: null,
        source: 'contact',
    },
];

function normalizeUrl(rawUrl: string): string {
    return rawUrl
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\/(www\.)?/, '')
        .replace(/\/+$/, '');
}

function formatSocialLabel(platform: string, label?: string | null): string {
    const cleanLabel = label?.trim();
    if (cleanLabel) return cleanLabel;

    const normalizedPlatform = platform.trim().toLowerCase();
    return PLATFORM_LABELS[normalizedPlatform] || platform.trim() || 'Link';
}

function deduplicateLinks(items: FooterLinkItem[]): FooterLinkItem[] {
    const seenUrls = new Set<string>();
    const result: FooterLinkItem[] = [];

    for (const item of items) {
        const cleanUrl = item.url?.trim();
        const cleanLabel = item.label?.trim();
        if (!cleanUrl || !cleanLabel) continue;

        const key = normalizeUrl(cleanUrl);
        if (!key || seenUrls.has(key)) continue;

        seenUrls.add(key);
        result.push({
            ...item,
            label: cleanLabel,
            url: cleanUrl,
            iconUrl: item.iconUrl?.trim() || null,
        });
    }

    return result;
}

const getCachedFooterLinks = unstable_cache(
    async (): Promise<FooterLinkItem[]> => {
        const candidates: FooterLinkItem[] = [];

        try {
            const [contactSocials, aboutPage] = await Promise.all([
                prisma.contactSocialLink.findMany({
                    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
                }),
                prisma.aboutPage.findUnique({
                    where: { id: 1 },
                    select: { portfolioUrl: true, portfolioLbl: true },
                }),
            ]);

            for (const social of contactSocials) {
                if (social.url?.trim()) {
                    candidates.push({
                        key: `contact-${social.id}`,
                        platform: social.platform || 'custom',
                        label: formatSocialLabel(social.platform, social.label),
                        url: social.url.trim(),
                        iconUrl: social.iconUrl ?? null,
                        source: 'contact',
                    });
                }
            }

            if (aboutPage?.portfolioUrl?.trim()) {
                candidates.push({
                    key: 'about-portfolio',
                    platform: 'artstation',
                    label: aboutPage.portfolioLbl?.trim() || 'Portfolio',
                    url: aboutPage.portfolioUrl.trim(),
                    iconUrl: null,
                    source: 'about',
                });
            }
        } catch {

        }

        const uniqueLinks = deduplicateLinks(candidates);
        return uniqueLinks.length > 0 ? uniqueLinks : FALLBACK_LINKS;
    },
    ['footer-links-v2'],
    {
        tags: ['footer-links'],
        revalidate: 3600,
    }
);

export default async function Footer() {
    const links = await getCachedFooterLinks();

    return (
        <footer className="w-full bg-[#0D0D0F] border-t border-neutral-800/90 text-neutral-400 text-xs">
            <div className="max-w-7xl mx-auto px-6 py-7 flex flex-col lg:flex-row items-center justify-between gap-5">
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-5 text-center sm:text-left">
                    <span className="text-neutral-500">
                        © Max Marharit. All rights reserved.
                    </span>
                    <nav className="flex items-center gap-4 text-[11px] uppercase tracking-widest text-neutral-500">
                        <Link
                            href="/about"
                            className="hover:text-[var(--btn-color,#38BDF8)] transition-colors"
                        >
                            About
                        </Link>
                        <Link
                            href="/contact"
                            className="hover:text-[var(--btn-color,#38BDF8)] transition-colors"
                        >
                            Contact
                        </Link>
                    </nav>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2.5">
                    {links.map((item) => (
                        <a
                            key={item.key}
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={item.label}
                            title={item.label}
                            className="inline-flex items-center justify-center rounded-md hover:opacity-85 transition-opacity"
                        >
                            <SocialTechIcon
                                platform={item.platform}
                                iconUrl={item.iconUrl}
                                size={36}
                            />
                        </a>
                    ))}
                </div>
            </div>
        </footer>
    );
}