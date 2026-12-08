import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const ALLOWED_SLUGS = ['about', 'faq', 'contact'] as const;

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    const { slug } = await context.params;
    if (!ALLOWED_SLUGS.includes(slug as (typeof ALLOWED_SLUGS)[number])) {
        return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const page = await prisma.sitePage.findUnique({ where: { slug } });
    return NextResponse.json({ page });
}

export async function PUT(
    req: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await context.params;
        if (!ALLOWED_SLUGS.includes(slug as (typeof ALLOWED_SLUGS)[number])) {
            return NextResponse.json({ error: 'Invalid partition' }, { status: 400 });
        }

        const { title, content } = await req.json();
        if (!title?.trim() || typeof content !== 'string') {
            return NextResponse.json({ error: 'Fill in the title and text' }, { status: 400 });
        }

        const page = await prisma.sitePage.upsert({
            where: { slug },
            update: { title: title.trim(), content: content.trim() },
            create: { slug, title: title.trim(), content: content.trim() },
        });

        return NextResponse.json({ page });
    } catch (err) {
        console.error('PUT /api/admin/pages/[slug] error:', err);
        return NextResponse.json({ error: 'Error saving page' }, { status: 500 });
    }
}