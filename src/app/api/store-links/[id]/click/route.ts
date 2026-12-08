import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id } = await context.params;
    const linkId = Number(id);

    if (!Number.isInteger(linkId) || linkId <= 0) {
        return NextResponse.json({ error: 'Invalid link id' }, { status: 400 });
    }

    try {
        const updated = await prisma.$transaction(async (tx) => {
            const link = await tx.storeLink.update({
                where: { id: linkId },
                data: { clicksCount: { increment: 1 } },
            });

            await tx.storeLinkClickEvent.create({
                data: {
                    storeLinkId: link.id,
                    productId: link.productId,
                },
            });

            return link;
        });

        return NextResponse.json({ clicksCount: updated.clicksCount });
    } catch {
        return NextResponse.json({ error: 'Link not found' }, { status: 404 });
    }
}