import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';

export const getCachedSiteSettings = unstable_cache(
    async () => {
        try {
            return await prisma.siteSetting.findUnique({ where: { id: 1 } });
        } catch {
            return null;
        }
    },
    ['site-settings-id-1'],
    {
        tags: ['site-settings'],
        revalidate: 3600,
    }
);