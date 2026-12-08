import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateUniqueSlug } from '@/lib/slug';

function parsePriceNumeric(raw: string): number {
    const normalized = raw.trim().toLowerCase().replace(',', '.');
    if (!normalized || normalized.includes('free') || normalized.includes('бесплат')) {
        return 0;
    }
    const match = normalized.match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : 0;
}

function normalizeFormatsList(input: unknown): string[] {
    if (Array.isArray(input)) {
        return Array.from(
            new Set(
                input
                    .filter((v): v is string => typeof v === 'string')
                    .map((v) => v.trim())
                    .filter(Boolean)
            )
        );
    }
    if (typeof input === 'string') {
        return Array.from(
            new Set(
                input
                    .split(',')
                    .map((v) => v.trim())
                    .filter(Boolean)
            )
        );
    }
    return [];
}

export async function GET() {
    try {
        const products = await prisma.product.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                category: true,
                images: { orderBy: { order: 'asc' } },
                storeLinks: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
            },
        });
        return NextResponse.json({ products });
    } catch (err) {
        console.error('GET /api/admin/products error:', err);
        return NextResponse.json({ error: 'Error loading products' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const {
            title,
            price,
            description,
            categoryId,
            tags,
            coverImage,
            formats,
            fileFormat,
            softwareVersion,
            images = [],
            storeLinks = [],
        } = body;

        if (!title?.trim() || !price?.trim() || !description?.trim() || !categoryId) {
            return NextResponse.json(
                { error: 'Enter the name, price, and description, and select a category' },
                { status: 400 }
            );
        }

        const category = await prisma.category.findUnique({
            where: { id: Number(categoryId) },
        });
        if (!category) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        const cleanImages = Array.isArray(images)
            ? images
                .filter((url: unknown): url is string => typeof url === 'string' && url.trim().length > 0)
                .map((url: string, idx: number) => ({
                    url: url.trim(),
                    order: idx,
                    isCover: idx === 0,
                }))
            : [];

        const resolvedCover =
            typeof coverImage === 'string' && coverImage.trim().length > 0
                ? coverImage.trim()
                : cleanImages[0]?.url || null;


        const finalImages =
            resolvedCover && !cleanImages.some((img) => img.url === resolvedCover)
                ? [
                    { url: resolvedCover, order: 0, isCover: true },
                    ...cleanImages.map((img, idx) => ({ ...img, order: idx + 1, isCover: false })),
                ]
                : cleanImages.map((img, idx) => ({
                    ...img,
                    order: idx,
                    isCover: resolvedCover ? img.url === resolvedCover : idx === 0,
                }));

        const formatList = normalizeFormatsList(formats);
        if (fileFormat?.trim()) {
            for (const part of String(fileFormat).split(',')) {
                const p = part.trim();
                if (p && !formatList.includes(p)) formatList.push(p);
            }
        }

        for (const fmt of formatList) {
            await prisma.formatOption
                .upsert({
                    where: { name: fmt },
                    update: {},
                    create: { name: fmt },
                })
                .catch(() => null);
        }

        const cleanStoreLinks = Array.isArray(storeLinks)
            ? storeLinks
                .filter(
                    (l: { storeName?: string; url?: string }) =>
                        Boolean(l?.storeName?.trim()) && Boolean(l?.url?.trim())
                )
                .map(
                    (
                        l: {
                            storeName: string;
                            licenseType?: string;
                            buttonLabel?: string;
                            url: string;
                        },
                        idx: number
                    ) => ({
                        storeName: l.storeName.trim(),
                        licenseType: l.licenseType?.trim() || '',
                        buttonLabel: l.buttonLabel?.trim() || '',
                        url: l.url.trim(),
                        order: idx,
                    })
                )
            : [];

        const cleanTags =
            typeof tags === 'string'
                ? tags
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .join(', ')
                : Array.isArray(tags)
                    ? tags.map((t) => String(t).trim()).filter(Boolean).join(', ')
                    : null;

        const slug = await generateUniqueSlug(title);

        const created = await prisma.product.create({
            data: {
                slug,
                title: title.trim(),
                price: price.trim(),
                priceValue: parsePriceNumeric(price),
                description: description.trim(),
                tags: cleanTags || null,
                coverImage: resolvedCover,
                formats: formatList.length > 0 ? JSON.stringify(formatList) : null,
                fileFormat: formatList.length > 0 ? formatList.join(', ') : fileFormat?.trim() || null,
                softwareVersion: softwareVersion?.trim() || null,
                categoryId: category.id,
                images: { create: finalImages },
                storeLinks: { create: cleanStoreLinks },
            },
            include: {
                category: true,
                images: { orderBy: { order: 'asc' } },
                storeLinks: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
            },
        });

        return NextResponse.json({ product: created }, { status: 201 });
    } catch (err) {
        console.error('POST /api/admin/products error:', err);
        return NextResponse.json({ error: 'Error creating product' }, { status: 500 });
    }
}