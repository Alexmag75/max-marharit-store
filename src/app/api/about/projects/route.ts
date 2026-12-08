import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
        const title = typeof body.title === 'string' ? body.title.trim() : '';

        if (!imageUrl) {
            return NextResponse.json({ error: 'imageUrl is required' }, { status: 400 });
        }
        await prisma.aboutPage.upsert({
            where: { id: 1 },
            update: {},
            create: {
                id: 1,
                bio: '',
            },
        });

        const lastItem = await prisma.aboutProject.findFirst({
            where: { aboutId: 1 },
            orderBy: { sortOrder: 'desc' },
        });

        const created = await prisma.aboutProject.create({
            data: {
                aboutId: 1,
                imageUrl,
                title: title || null,
                sortOrder: (lastItem?.sortOrder ?? -1) + 1,
            },
        });

        revalidatePath('/about');
        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        console.error('POST /api/about/projects error:', error);
        return NextResponse.json({ error: 'Failed to add project image' }, { status: 500 });
    }
}