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
    source: 'contact';
}

function normalizeUrl(rawUrl: string): string {
    return rawUrl
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\/(www\.)?/, '')
        .replace(/\/+$/, '');
}

function deduplicateLinks(items: FooterLinkItem[]): FooterLinkItem[] {
    const seenUrls = new Set<string>();
    const result: FooterLinkItem[] = [];

    for (const item of items) {
        const cleanUrl = item.url?.trim();
        const cleanLabel = item.label?.trim() || 'Link';
        const cleanIcon = item.iconUrl?.trim() || null;

        if (!cleanUrl || !cleanIcon) continue;

        const key = normalizeUrl(cleanUrl);
        if (!key || seenUrls.has(key)) continue;

        seenUrls.add(key);
        result.push({
            ...item,
            label: cleanLabel,
            url: cleanUrl,
            iconUrl: cleanIcon,
        });
    }

    return result;
}

const getCachedFooterLinks = unstable_cache(
    async (): Promise<FooterLinkItem[]> => {
        const candidates: FooterLinkItem[] = [];

        try {
            const contactSocials = await prisma.contactSocialLink.findMany({
                orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            });

            for (const social of contactSocials) {
                if (social.url?.trim() && social.iconUrl?.trim()) {
                    candidates.push({
                        key: `contact-${social.id}`,
                        platform: social.platform || 'custom',
                        label: social.label?.trim() || social.platform?.trim() || 'Link',
                        url: social.url.trim(),
                        iconUrl: social.iconUrl.trim(),
                        source: 'contact',
                    });
                }
            }
        } catch {
            return [];
        }

        return deduplicateLinks(candidates);
    },
    ['footer-links-v3'],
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

                {links.length > 0 && (
                    <div className="flex items-center gap-3">
                        {links.map((item) => (
                            <a
                                key={item.key}
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={item.label}
                                className="group inline-flex items-center justify-center"
                            >
                                <SocialTechIcon
                                    label={item.label}
                                    iconUrl={item.iconUrl}
                                    size={36}
                                />
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </footer>
    );
}