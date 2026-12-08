import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const projectId = Number(id);
        if (!Number.isInteger(projectId)) {
            return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
        }

        const body = await req.json();
        const updated = await prisma.aboutProject.update({
            where: { id: projectId },
            data: {
                ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
                ...(typeof body.title === 'string' ? { title: body.title.trim() || null } : {}),
            },
        });

        revalidatePath('/about');
        return NextResponse.json(updated);
    } catch (error) {
        console.error('PATCH /api/about/projects/[id] error:', error);
        return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const projectId = Number(id);
        if (!Number.isInteger(projectId)) {
            return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
        }

        await prisma.aboutProject.delete({ where: { id: projectId } });
        revalidatePath('/about');
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('DELETE /api/about/projects/[id] error:', error);
        return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
    }
}