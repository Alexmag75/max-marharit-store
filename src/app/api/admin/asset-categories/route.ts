import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const assetCategories = await prisma.assetCategoryOption.findMany({
            orderBy: { name: 'asc' },
        });
        return NextResponse.json({ assetCategories });
    } catch {
        return NextResponse.json(
            { error: 'Failed to load asset categories' },
            { status: 500 }
        );
    }
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        const existing = await prisma.assetCategoryOption.findUnique({
            where: { name },
        });
        if (existing) {
            return NextResponse.json({ assetCategory: existing });
        }

        const assetCategory = await prisma.assetCategoryOption.create({
            data: { name },
        });
        return NextResponse.json({ assetCategory });
    } catch {
        return NextResponse.json(
            { error: 'Error creating asset category' },
            { status: 500 }
        );
    }
}

export async function DELETE(req: Request) {
    try {
        const body = await req.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }

        await prisma.assetCategoryOption.delete({
            where: { name },
        });
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json(
            { error: 'Error deleting asset category' },
            { status: 500 }
        );
    }
}