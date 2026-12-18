import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';

const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    'http://localhost:3000'
).replace(/\/+$/, '');

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    await connection();

    const [categories, products] = await Promise.all([
        prisma.category.findMany({
            select: { slug: true },
        }),
        prisma.product.findMany({
            select: { slug: true, updatedAt: true },
        }),
    ]);

    const staticRoutes: MetadataRoute.Sitemap = [
        {
            url: `${siteUrl}/`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1,
        },
    ];

    const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
        url: `${siteUrl}/store/${cat.slug}`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.8,
    }));

    const productRoutes: MetadataRoute.Sitemap = products.map((prod) => ({
        url: `${siteUrl}/product/${prod.slug}`,
        lastModified: prod.updatedAt ?? new Date(),
        changeFrequency: 'weekly',
        priority: 0.9,
    }));

    return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
