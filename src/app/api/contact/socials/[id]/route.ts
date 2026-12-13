import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const itemId = Number(id);
        if (!Number.isInteger(itemId)) {
            return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
        }

        const body = await req.json();
        const updated = await prisma.contactSocialLink.update({
            where: { id: itemId },
            data: {
                ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
                ...(typeof body.platform === 'string' ? { platform: body.platform.trim() } : {}),
                ...(typeof body.url === 'string' ? { url: body.url.trim() } : {}),
                ...(typeof body.label === 'string' ? { label: body.label.trim() || null } : {}),
                ...(body.iconUrl !== undefined
                    ? { iconUrl: typeof body.iconUrl === 'string' && body.iconUrl.trim() ? body.iconUrl.trim() : null }
                    : {}),
            },
        });

        revalidatePath('/contact');
        revalidateTag('footer-links', 'max')
        return NextResponse.json(updated);
    } catch (error) {
        console.error('PATCH /api/contact/socials/[id] error:', error);
        return NextResponse.json({ error: 'Failed to update social link' }, { status: 500 });
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params;
        const itemId = Number(id);
        if (!Number.isInteger(itemId)) {
            return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
        }

        await prisma.contactSocialLink.delete({ where: { id: itemId } });
        revalidatePath('/contact');
        revalidateTag('footer-links', 'max')
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('DELETE /api/contact/socials/[id] error:', error);
        return NextResponse.json({ error: 'Failed to delete social link' }, { status: 500 });
    }
}