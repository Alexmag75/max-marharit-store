import 'server-only';
import { prisma } from '@/lib/prisma';
import type { StatsPayload, StoreStatItem } from '@/components/admin/StatsDashboardClient';
import type { StatsCategoryOption, StatsProductRow } from '@/components/StatsProductsTable';

export async function getAllTimeStats(): Promise<{
    initialData: StatsPayload;
    categoryOptions: StatsCategoryOption[];
}> {
    const [categories, products, viewDates, clickDates] = await Promise.all([
        prisma.category.findMany({
            orderBy: { id: 'asc' },
            include: {
                _count: { select: { products: true } },
            },
        }),
        prisma.product.findMany({
            orderBy: { viewsCount: 'desc' },
            include: {
                category: true,
                storeLinks: { orderBy: { id: 'asc' } },
            },
        }),
        prisma.productViewEvent.findMany({
            select: { createdAt: true },
        }),
        prisma.storeLinkClickEvent.findMany({
            select: { createdAt: true },
        }),
    ]);

    const yearsSet = new Set<number>([new Date().getUTCFullYear()]);
    for (const ev of viewDates) yearsSet.add(ev.createdAt.getUTCFullYear());
    for (const ev of clickDates) yearsSet.add(ev.createdAt.getUTCFullYear());
    const availableYears = Array.from(yearsSet).sort((a, b) => b - a);

    const totalStoreClicks = products.reduce(
        (sum, p) => sum + p.storeLinks.reduce((s, l) => s + l.clicksCount, 0),
        0
    );

    const totalProductViews = products.reduce((sum, p) => sum + p.viewsCount, 0);

    const storeMap = new Map<
        string,
        { storeName: string; clicks: number; linksCount: number; productIds: Set<number> }
    >();

    for (const p of products) {
        for (const link of p.storeLinks) {
            const rawName = (link.storeName || '').trim() || 'Без названия';
            const key = rawName.toLowerCase();
            const existing = storeMap.get(key);
            if (existing) {
                existing.clicks += link.clicksCount;
                existing.linksCount += 1;
                existing.productIds.add(p.id);
            } else {
                storeMap.set(key, {
                    storeName: rawName,
                    clicks: link.clicksCount,
                    linksCount: 1,
                    productIds: new Set([p.id]),
                });
            }
        }
    }

    const storeStats: StoreStatItem[] = Array.from(storeMap.values())
        .map((item) => ({
            storeName: item.storeName,
            clicks: item.clicks,
            linksCount: item.linksCount,
            productsCount: item.productIds.size,
        }))
        .sort((a, b) => b.clicks - a.clicks || a.storeName.localeCompare(b.storeName));

    const categoryOptions: StatsCategoryOption[] = categories.map((cat) => ({
        id: cat.id,
        title: cat.title,
    }));

    const productRows: StatsProductRow[] = products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        viewsCount: p.viewsCount,
        categoryId: p.category.id,
        categoryTitle: p.category.title,
        storeLinks: p.storeLinks.map((l) => ({
            id: l.id,
            storeName: l.storeName,
            clicksCount: l.clicksCount,
        })),
    }));

    const initialData: StatsPayload = {
        availableYears,
        totalProductViews,
        totalStoreClicks,
        totalProductsCount: products.length,
        storeStats,
        categoryStats: categories.map((cat) => ({
            id: cat.id,
            title: cat.title,
            productsCount: cat._count.products,
            viewsCount: cat.viewsCount,
        })),
        productRows,
    };

    return { initialData, categoryOptions };
}