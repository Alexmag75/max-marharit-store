import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

async function getOrCreateContact() {
    let page = await prisma.contactPage.findUnique({
        where: { id: 1 },
        include: { socials: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
    });

    if (!page) {
        page = await prisma.contactPage.create({
            data: {
                id: 1,
                title: 'CONTACT',
                emailLabel: 'EMAIL',
                email: 'maxmarharit@gmail.com',
                socialLabel: 'SOCIAL MEDIA',
                socials: {
                    create: [
                        { platform: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/', sortOrder: 0 },
                        { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/', sortOrder: 1 },
                        { platform: 'artstation', label: 'ArtStation', url: 'https://www.artstation.com/', sortOrder: 2 },
                        { platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/', sortOrder: 3 },
                    ],
                },
            },
            include: { socials: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
        });
    }

    return page;
}

export async function GET() {
    try {
        const data = await getOrCreateContact();
        return NextResponse.json(data);
    } catch (error) {
        console.error('GET /api/contact error:', error);
        return NextResponse.json({ error: 'Failed to load Contact page' }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();

        const updated = await prisma.contactPage.upsert({
            where: { id: 1 },
            update: {
                title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'CONTACT',
                emailLabel:
                    typeof body.emailLabel === 'string' && body.emailLabel.trim()
                        ? body.emailLabel.trim()
                        : 'EMAIL',
                email:
                    typeof body.email === 'string' && body.email.trim()
                        ? body.email.trim()
                        : 'maxmarharit@gmail.com',
                socialLabel:
                    typeof body.socialLabel === 'string' && body.socialLabel.trim()
                        ? body.socialLabel.trim()
                        : 'SOCIAL MEDIA',
            },
            create: {
                id: 1,
                title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'CONTACT',
                emailLabel:
                    typeof body.emailLabel === 'string' && body.emailLabel.trim()
                        ? body.emailLabel.trim()
                        : 'EMAIL',
                email:
                    typeof body.email === 'string' && body.email.trim()
                        ? body.email.trim()
                        : 'maxmarharit@gmail.com',
                socialLabel:
                    typeof body.socialLabel === 'string' && body.socialLabel.trim()
                        ? body.socialLabel.trim()
                        : 'SOCIAL MEDIA',
            },
            include: { socials: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
        });

        revalidatePath('/contact');
        return NextResponse.json(updated);
    } catch (error) {
        console.error('PUT /api/contact error:', error);
        return NextResponse.json({ error: 'Failed to update Contact page' }, { status: 500 });
    }
}