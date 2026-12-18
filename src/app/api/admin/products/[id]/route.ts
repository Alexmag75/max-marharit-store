import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { prisma } from '@/lib/prisma';
import { generateUniqueSlug } from '@/lib/slug';

interface IncomingStoreLink {
    id?: number | string | null;
    storeName?: string;
    licenseType?: string;
    buttonLabel?: string;
    url?: string;
}

interface NormalizedStoreLink {
    id: number | null;
    storeName: string;
    licenseType: string;
    buttonLabel: string;
    url: string;
    order: number;
}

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

function normalizeAssetCategoriesList(input: unknown): string[] {
    const result: string[] = [];
    const pushVal = (v: unknown) => {
        if (typeof v !== 'string') return;
        const clean = v.trim();
        if (clean && !result.some((x) => x.toLowerCase() === clean.toLowerCase())) {
            result.push(clean);
        }
    };

    if (Array.isArray(input)) {
        input.forEach(pushVal);
    } else if (typeof input === 'string' && input.trim()) {
        const trimmed = input.trim();
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) parsed.forEach(pushVal);
            } catch {
                trimmed.split(',').forEach(pushVal);
            }
        } else {
            trimmed.split(',').forEach(pushVal);
        }
    }

    return result;
}

function parseOptionalLinkId(raw: unknown): number | null {
    if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) {
        return raw;
    }
    if (typeof raw === 'string' && raw.trim() !== '') {
        const parsed = Number(raw);
        if (Number.isInteger(parsed) && parsed > 0) {
            return parsed;
        }
    }
    return null;
}

async function deleteLocalFileIfUnused(url: string) {
    if (!url || typeof url !== 'string') return;
    if (!url.startsWith('/uploads/') || url.includes('..') || url.includes('\\')) {
        return;
    }

    const [usedInProductCover, usedInProductImages, usedInCategories, usedInSocials] =
        await Promise.all([
            prisma.product.findFirst({
                where: { coverImage: url },
                select: { id: true },
            }),
            prisma.productImage.findFirst({
                where: { url },
                select: { id: true },
            }),
            prisma.category.findFirst({
                where: { coverUrl: url },
                select: { id: true },
            }),
            prisma.contactSocialLink.findFirst({
                where: { iconUrl: url },
                select: { id: true },
            }),
        ]);

    if (usedInProductCover || usedInProductImages || usedInCategories || usedInSocials) {
        return;
    }

    const publicRoot = path.resolve(process.cwd(), 'public');
    const uploadsRoot = path.resolve(publicRoot, 'uploads');
    const targetPath = path.resolve(publicRoot, url.replace(/^\/+/, ''));

    if (!targetPath.startsWith(uploadsRoot + path.sep)) {
        return;
    }

    try {
        await fs.unlink(targetPath);
    } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== 'ENOENT') {
            console.error(`Failed to delete local upload ${url}:`, err);
        }
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const productId = Number(id);
        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json({ error: 'Incorrect ID' }, { status: 400 });
        }

        const existing = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                images: true,
                storeLinks: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
            },
        });
        if (!existing) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        const body = await req.json();
        const {
            title,
            price,
            description,
            categoryId,
            assetCategories,
            assetCategoryId,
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

        const slug =
            existing.title !== title.trim()
                ? await generateUniqueSlug(title.trim(), productId)
                : existing.slug;

        const cleanImages = Array.isArray(images)
            ? images
                .filter(
                    (url: unknown): url is string =>
                        typeof url === 'string' && url.trim().length > 0
                )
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
                    ...cleanImages.map((img, idx) => ({
                        ...img,
                        order: idx + 1,
                        isCover: false,
                    })),
                ]
                : cleanImages.map((img, idx) => ({
                    ...img,
                    order: idx,
                    isCover: resolvedCover ? img.url === resolvedCover : idx === 0,
                }));

        const formatList = normalizeFormatsList(formats);
        if (formatList.length === 0 && typeof fileFormat === 'string' && fileFormat.trim()) {
            for (const part of fileFormat.split(',')) {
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

        const assetCategoryList = normalizeAssetCategoriesList(assetCategories);
        for (const acName of assetCategoryList) {
            await prisma.assetCategoryOption
                .upsert({
                    where: { name: acName },
                    update: {},
                    create: { name: acName },
                })
                .catch(() => null);
        }

        let resolvedAssetCategoryId: number | null | undefined = undefined;
        if (assetCategoryId === null || assetCategoryId === '') {
            resolvedAssetCategoryId = null;
        } else if (assetCategoryId !== undefined && Number.isFinite(Number(assetCategoryId))) {
            resolvedAssetCategoryId = Number(assetCategoryId);
        } else if (assetCategories !== undefined) {
            if (assetCategoryList.length === 0) {
                resolvedAssetCategoryId = null;
            } else {
                const firstOption = await prisma.assetCategoryOption
                    .findUnique({ where: { name: assetCategoryList[0] } })
                    .catch(() => null);
                resolvedAssetCategoryId = firstOption ? firstOption.id : null;
            }
        }

        const softwareList =
            typeof softwareVersion === 'string'
                ? Array.from(
                    new Set(
                        softwareVersion
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                    )
                )
                : [];

        for (const sw of softwareList) {
            await prisma.softwareOption
                .upsert({
                    where: { name: sw },
                    update: {},
                    create: { name: sw },
                })
                .catch(() => null);
        }

        const cleanStoreLinks: NormalizedStoreLink[] = Array.isArray(storeLinks)
            ? storeLinks
                .filter(
                    (l: IncomingStoreLink) =>
                        Boolean(l?.storeName?.trim()) && Boolean(l?.url?.trim())
                )
                .map((l: IncomingStoreLink, idx: number) => ({
                    id: parseOptionalLinkId(l.id),
                    storeName: l.storeName!.trim(),
                    licenseType: l.licenseType?.trim() || '',
                    buttonLabel: l.buttonLabel?.trim() || '',
                    url: l.url!.trim(),
                    order: idx,
                }))
            : [];

        const existingLinks = existing.storeLinks;
        const existingById = new Map(existingLinks.map((l) => [l.id, l]));
        const existingByStoreName = new Map(
            existingLinks.map((l) => [l.storeName.trim().toLowerCase(), l])
        );
        const matchedExistingIds = new Set<number>();

        const linkOperations = cleanStoreLinks.map((item) => {
            const byIdMatch =
                item.id && existingById.has(item.id) && !matchedExistingIds.has(item.id)
                    ? existingById.get(item.id)!
                    : null;

            const nameKey = item.storeName.toLowerCase();
            const byNameCandidate = existingByStoreName.get(nameKey);
            const byNameMatch =
                !byIdMatch &&
                byNameCandidate &&
                !matchedExistingIds.has(byNameCandidate.id)
                    ? byNameCandidate
                    : null;

            const matched = byIdMatch || byNameMatch;

            if (matched) {
                matchedExistingIds.add(matched.id);
                return prisma.storeLink.update({
                    where: { id: matched.id },
                    data: {
                        storeName: item.storeName,
                        licenseType: item.licenseType,
                        buttonLabel: item.buttonLabel,
                        url: item.url,
                        order: item.order,
                    },
                });
            }

            return prisma.storeLink.create({
                data: {
                    productId,
                    storeName: item.storeName,
                    licenseType: item.licenseType,
                    buttonLabel: item.buttonLabel,
                    url: item.url,
                    order: item.order,
                },
            });
        });

        const linkIdsToDelete = existingLinks
            .filter((l) => !matchedExistingIds.has(l.id))
            .map((l) => l.id);

        const cleanTags =
            typeof tags === 'string'
                ? tags
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .join(', ')
                : Array.isArray(tags)
                    ? tags
                        .map((t) => String(t).trim())
                        .filter(Boolean)
                        .join(', ')
                    : null;

        const oldUrls = Array.from(
            new Set([
                ...existing.images.map((i) => i.url),
                ...(existing.coverImage ? [existing.coverImage] : []),
            ])
        );

        const nextUrlsSet = new Set(finalImages.map((i) => i.url));
        if (resolvedCover) nextUrlsSet.add(resolvedCover);

        await prisma.$transaction([
            prisma.productImage.deleteMany({ where: { productId } }),
            ...(linkIdsToDelete.length > 0
                ? [prisma.storeLink.deleteMany({ where: { id: { in: linkIdsToDelete } } })]
                : []),
            ...linkOperations,
            prisma.product.update({
                where: { id: productId },
                data: {
                    slug,
                    title: title.trim(),
                    price: price.trim(),
                    priceValue: parsePriceNumeric(price),
                    description: description.trim(),
                    tags: cleanTags || null,
                    coverImage: resolvedCover,
                    formats: formatList.length > 0 ? JSON.stringify(formatList) : null,
                    fileFormat:
                        formatList.length > 0
                            ? formatList.join(', ')
                            : fileFormat?.trim() || null,
                    softwareVersion: softwareVersion?.trim() || null,
                    categoryId: category.id,
                    ...(assetCategories !== undefined
                        ? {
                            assetCategories:
                                assetCategoryList.length > 0
                                    ? JSON.stringify(assetCategoryList)
                                    : null,
                        }
                        : {}),
                    ...(resolvedAssetCategoryId !== undefined
                        ? { assetCategoryId: resolvedAssetCategoryId }
                        : {}),
                    images: { create: finalImages },
                },
            }),
        ]);

        for (const oldUrl of oldUrls) {
            if (!nextUrlsSet.has(oldUrl)) {
                await deleteLocalFileIfUnused(oldUrl);
            }
        }

        const updated = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                category: true,
                assetCategory: true,
                images: { orderBy: { order: 'asc' } },
                storeLinks: { orderBy: [{ order: 'asc' }, { id: 'asc' }] },
            },
        });

        return NextResponse.json({ product: updated });
    } catch (err) {
        console.error('PATCH /api/admin/products/[id] error:', err);
        return NextResponse.json({ error: 'Product update error' }, { status: 500 });
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const productId = Number(id);
        if (!Number.isInteger(productId) || productId <= 0) {
            return NextResponse.json({ error: 'Incorrect ID' }, { status: 400 });
        }

        const existing = await prisma.product.findUnique({
            where: { id: productId },
            include: { images: true },
        });
        if (!existing) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        const imageUrls = Array.from(
            new Set([
                ...existing.images.map((i) => i.url),
                ...(existing.coverImage ? [existing.coverImage] : []),
            ])
        );

        await prisma.$transaction([
            prisma.productImage.deleteMany({ where: { productId } }),
            prisma.storeLink.deleteMany({ where: { productId } }),
            prisma.product.delete({ where: { id: productId } }),
        ]);

        for (const url of imageUrls) {
            await deleteLocalFileIfUnused(url);
        }

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error('DELETE /api/admin/products/[id] error:', err);
        return NextResponse.json({ error: 'Error deleting product' }, { status: 500 });
    }
}
