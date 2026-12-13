import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const platform = typeof body.platform === 'string' ? body.platform.trim() : 'artstation';
        const url = typeof body.url === 'string' ? body.url.trim() : '';
        const label = typeof body.label === 'string' ? body.label.trim() : '';
        const iconUrl = typeof body.iconUrl === 'string' ? body.iconUrl.trim() : '';

        if (!url) {
            return NextResponse.json({ error: 'Provide a link (URL)' }, { status: 400 });
        }

        await prisma.contactPage.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        });

        const lastItem = await prisma.contactSocialLink.findFirst({
            where: { contactId: 1 },
            orderBy: { sortOrder: 'desc' },
        });

        const created = await prisma.contactSocialLink.create({
            data: {
                contactId: 1,
                platform,
                label: label || platform.toUpperCase(),
                url,
                iconUrl: iconUrl || null,
                sortOrder: (lastItem?.sortOrder ?? -1) + 1,
            },
        });

        revalidatePath('/contact');
        revalidateTag('footer-links', 'max')
        return NextResponse.json(created, { status: 201 });
    } catch (error) {
        console.error('POST /api/contact/socials error:', error);
        return NextResponse.json({ error: 'Failed to add social link' }, { status: 500 });
    }
}