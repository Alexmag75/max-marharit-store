import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const formats = await prisma.formatOption.findMany({
            orderBy: { name: 'asc' },
        });
        return NextResponse.json({ formats });
    } catch (err) {
        console.error('GET /api/admin/formats error:', err);
        return NextResponse.json({ error: 'Error loading formats' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        if (!name) {
            return NextResponse.json({ error: 'Specify the name of the format/software' }, { status: 400 });
        }

        const existing = await prisma.formatOption.findFirst({
            where: { name: { equals: name } },
        });
        if (existing) {
            return NextResponse.json({ format: existing }, { status: 200 });
        }

        const format = await prisma.formatOption.create({
            data: { name },
        });

        return NextResponse.json({ format }, { status: 201 });
    } catch (err) {
        console.error('POST /api/admin/formats error:', err);
        return NextResponse.json({ error: 'Error adding format' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}));
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!name) {
            return NextResponse.json({ error: 'Format name not specified' }, { status: 400 });
        }

        await prisma.formatOption.deleteMany({
            where: { name: { equals: name } },
        });

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error('DELETE /api/admin/formats error:', err);
        return NextResponse.json({ error: 'Error deleting format' }, { status: 500 });
    }
}