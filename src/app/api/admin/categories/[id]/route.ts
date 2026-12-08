import { NextResponse } from 'next/server';
import { unlink } from 'fs/promises';
import path from 'path';
import { prisma } from '@/lib/prisma';

async function removeUnusedLocalUpload(fileUrl: string | null | undefined, excludeCategoryId?: number) {
    if (!fileUrl) return;
    if (!fileUrl.startsWith('/uploads/')) return;

    const sameCoverCount = await prisma.category.count({
        where: {
            coverUrl: fileUrl,
            ...(excludeCategoryId ? { id: { not: excludeCategoryId } } : {}),
        },
    });
    if (sameCoverCount > 0) return;

    const normalizedRel = fileUrl.replace(/^\/+/, '');
    const publicDir = path.join(process.cwd(), 'public');
    const fullPath = path.resolve(publicDir, normalizedRel);

    if (!fullPath.startsWith(publicDir)) return;

    try {
        await unlink(fullPath);
    } catch {
    }
}

export async function PATCH(
    req: Request,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id: rawId } = await context.params;
        const id = Number(rawId);
        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
        }

        const existing = await prisma.category.findUnique({ where: { id } });
        if (!existing) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        const body = await req.json();
        const updateData: {
            title?: string;
            slug?: string;
            description?: string | null;
            coverUrl?: string | null;
            order?: number;
            isVisible?: boolean;
        } = {};

        if (typeof body.title === 'string' && body.title.trim()) {
            updateData.title = body.title.trim();
        }
        if (typeof body.slug === 'string' && body.slug.trim()) {
            updateData.slug = body.slug.trim().toLowerCase().replace(/\s+/g, '-');
        }
        if (body.description !== undefined) {
            updateData.description =
                typeof body.description === 'string' ? body.description.trim() : null;
        }
        if (body.coverUrl !== undefined) {
            updateData.coverUrl =
                typeof body.coverUrl === 'string' && body.coverUrl.trim()
                    ? body.coverUrl.trim()
                    : null;
        }
        if (body.order !== undefined && Number.isFinite(Number(body.order))) {
            updateData.order = Number(body.order);
        }
        if (typeof body.isVisible === 'boolean') {
            updateData.isVisible = body.isVisible;
        }

        const category = await prisma.category.update({
            where: { id },
            data: updateData,
        });

        if (
            body.coverUrl !== undefined &&
            existing.coverUrl &&
            existing.coverUrl !== category.coverUrl
        ) {
            await removeUnusedLocalUpload(existing.coverUrl, id);
        }

        return NextResponse.json({ category });
    } catch (error) {
        console.error('PATCH /api/admin/categories/[id] error:', error);
        return NextResponse.json({ error: 'Category update error' }, { status: 500 });
    }
}

export async function DELETE(
    _req: Request,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id: rawId } = await context.params;
        const id = Number(rawId);
        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
        }

        const existing = await prisma.category.findUnique({
            where: { id },
            include: {
                _count: { select: { products: true } },
            },
        });

        if (!existing) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        if (existing._count.products > 0) {
            return NextResponse.json(
                {
                    error: `Cannot delete category «${existing.title}», as long as it contains products (${existing._count.products} things.). First, move them to another category.`,
                },
                { status: 400 }
            );
        }

        await prisma.category.delete({ where: { id } });
        await removeUnusedLocalUpload(existing.coverUrl, id);

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('DELETE /api/admin/categories/[id] error:', error);
        return NextResponse.json({ error: 'Error deleting category' }, { status: 500 });
    }
}