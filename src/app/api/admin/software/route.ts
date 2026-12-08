import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const software = await prisma.softwareOption.findMany({
            orderBy: { name: 'asc' },
        });
        return NextResponse.json({ software });
    } catch (err) {
        console.error('GET /api/admin/software error:', err);
        return NextResponse.json({ error: 'Error loading the list of programs' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!name) {
            return NextResponse.json({ error: 'Specify the name of the program' }, { status: 400 });
        }

        const existing = await prisma.softwareOption.findFirst({
            where: { name: { equals: name } },
        });
        if (existing) {
            return NextResponse.json({ software: existing }, { status: 200 });
        }

        const created = await prisma.softwareOption.create({
            data: { name },
        });

        return NextResponse.json({ software: created }, { status: 201 });
    } catch (err) {
        console.error('POST /api/admin/software error:', err);
        return NextResponse.json({ error: 'Error adding program' }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}));
        const name = typeof body?.name === 'string' ? body.name.trim() : '';
        if (!name) {
            return NextResponse.json({ error: 'Program name not specified' }, { status: 400 });
        }

        await prisma.softwareOption.deleteMany({
            where: { name: { equals: name } },
        });

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error('DELETE /api/admin/software error:', err);
        return NextResponse.json({ error: 'Error removing the program' }, { status: 500 });
    }
}