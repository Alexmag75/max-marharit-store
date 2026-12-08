import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function toSlug(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9а-яё\s-]/gi, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

export async function GET() {
    try {
        const categories = await prisma.category.findMany({
            orderBy: [{ order: 'asc' }, { id: 'asc' }],
            include: {
                _count: { select: { products: true } },
            },
        });
        return NextResponse.json({ categories });
    } catch (error) {
        console.error('GET /api/admin/categories error:', error);
        return NextResponse.json({ error: 'Error loading categories' }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        if (!title) {
            return NextResponse.json({ error: 'Enter the category nameи' }, { status: 400 });
        }

        const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : title;
        const slug = toSlug(rawSlug) || `category-${Date.now()}`;

        const existing = await prisma.category.findUnique({ where: { slug } });
        if (existing) {
            return NextResponse.json({ error: 'A category with this slug already exists' }, { status: 409 });
        }

        const category = await prisma.category.create({
            data: {
                title,
                slug,
                description: typeof body.description === 'string' ? body.description.trim() : null,
                coverUrl: typeof body.coverUrl === 'string' && body.coverUrl.trim() ? body.coverUrl.trim() : null,
                order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
                isVisible: typeof body.isVisible === 'boolean' ? body.isVisible : true,
            },
        });

        return NextResponse.json({ category }, { status: 201 });
    } catch (error) {
        console.error('POST /api/admin/categories error:', error);
        return NextResponse.json({ error: 'Error creating category' }, { status: 500 });
    }
}