import {connection, NextRequest, NextResponse} from 'next/server';
import { prisma } from '@/lib/prisma';
function getPeriodRange(
    period: string | null,
    yearParam: string | null,
    monthParam: string | null
): { gte: Date; lt: Date } | null {
    const now = new Date();
    const year = Number(yearParam) || now.getUTCFullYear();

    if (period === 'year') {
        return {
            gte: new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0)),
            lt: new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0)),
        };
    }

    if (period === 'month') {
        const rawMonth = Number(monthParam);
        const monthIndex =
            rawMonth >= 1 && rawMonth <= 12 ? rawMonth - 1 : now.getUTCMonth();

        return {
            gte: new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0)),
            lt: new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0)),
        };
    }

    return null;
}

export async function GET(req: NextRequest) {
    await connection();
    try {
        const { searchParams } = new URL(req.url);
        const period = searchParams.get('period') || 'all';
        const yearParam = searchParams.get('year');
        const monthParam = searchParams.get('month');

        const range = getPeriodRange(period, yearParam, monthParam);

        const [categories, products, allViewDates, allClickDates] = await Promise.all([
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
        for (const ev of allViewDates) yearsSet.add(ev.createdAt.getUTCFullYear());
        for (const ev of allClickDates) yearsSet.add(ev.createdAt.getUTCFullYear());
        const availableYears = Array.from(yearsSet).sort((a, b) => b - a);

        if (!range) {
            const totalProductViews = products.reduce((sum, p) => sum + p.viewsCount, 0);
            const totalStoreClicks = products.reduce(
                (sum, p) => sum + p.storeLinks.reduce((s, l) => s + l.clicksCount, 0),
                0
            );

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

            const storeStats = Array.from(storeMap.values())
                .map((item) => ({
                    storeName: item.storeName,
                    clicks: item.clicks,
                    linksCount: item.linksCount,
                    productsCount: item.productIds.size,
                }))
                .sort((a, b) => b.clicks - a.clicks || a.storeName.localeCompare(b.storeName));

            return NextResponse.json({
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
                productRows: products.map((p) => ({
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
                })),
            });
        }

        const [viewEvents, clickEvents] = await Promise.all([
            prisma.productViewEvent.findMany({
                where: { createdAt: { gte: range.gte, lt: range.lt } },
                select: { productId: true, categoryId: true },
            }),
            prisma.storeLinkClickEvent.findMany({
                where: { createdAt: { gte: range.gte, lt: range.lt } },
                select: { storeLinkId: true, productId: true },
            }),
        ]);

        const viewsByProduct = new Map<number, number>();
        const viewsByCategory = new Map<number, number>();
        for (const v of viewEvents) {
            viewsByProduct.set(v.productId, (viewsByProduct.get(v.productId) || 0) + 1);
            viewsByCategory.set(v.categoryId, (viewsByCategory.get(v.categoryId) || 0) + 1);
        }

        const clicksByLink = new Map<number, number>();
        for (const c of clickEvents) {
            clicksByLink.set(c.storeLinkId, (clicksByLink.get(c.storeLinkId) || 0) + 1);
        }

        const totalProductViews = viewEvents.length;
        const totalStoreClicks = clickEvents.length;

        const storeMap = new Map<
            string,
            { storeName: string; clicks: number; linksCount: number; productIds: Set<number> }
        >();

        const productRows = products.map((p) => {
            const linksWithClicks = p.storeLinks.map((l) => ({
                id: l.id,
                storeName: l.storeName,
                clicksCount: clicksByLink.get(l.id) || 0,
            }));

            for (const l of linksWithClicks) {
                const rawName = (l.storeName || '').trim() || 'Без названия';
                const key = rawName.toLowerCase();
                const existing = storeMap.get(key);
                if (existing) {
                    existing.clicks += l.clicksCount;
                    existing.linksCount += 1;
                    if (l.clicksCount > 0) existing.productIds.add(p.id);
                } else {
                    storeMap.set(key, {
                        storeName: rawName,
                        clicks: l.clicksCount,
                        linksCount: 1,
                        productIds: new Set(l.clicksCount > 0 ? [p.id] : []),
                    });
                }
            }

            return {
                id: p.id,
                title: p.title,
                slug: p.slug,
                viewsCount: viewsByProduct.get(p.id) || 0,
                categoryId: p.category.id,
                categoryTitle: p.category.title,
                storeLinks: linksWithClicks,
            };
        });

        productRows.sort((a, b) => b.viewsCount - a.viewsCount || a.title.localeCompare(b.title));

        const storeStats = Array.from(storeMap.values())
            .map((item) => ({
                storeName: item.storeName,
                clicks: item.clicks,
                linksCount: item.linksCount,
                productsCount: item.productIds.size,
            }))
            .sort((a, b) => b.clicks - a.clicks || a.storeName.localeCompare(b.storeName));

        return NextResponse.json({
            availableYears,
            totalProductViews,
            totalStoreClicks,
            totalProductsCount: products.length,
            storeStats,
            categoryStats: categories.map((cat) => ({
                id: cat.id,
                title: cat.title,
                productsCount: cat._count.products,
                viewsCount: viewsByCategory.get(cat.id) || 0,
            })),
            productRows,
        });
    } catch (error) {
        console.error('GET /api/admin/stats error:', error);
        return NextResponse.json({ error: 'Error loading statistics' }, { status: 500 });
    }
}