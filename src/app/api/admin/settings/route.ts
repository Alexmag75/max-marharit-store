import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { revalidatePath, revalidateTag } from 'next/cache';

const DEFAULT_SETTINGS = {
    id: 1,
    buttonColor: '#3B9EE8',
    buttonTextColor: '#FFFFFF',
    accentColor: '#38BDF8',
    headingFont: 'Oswald Bold',
    largeTextFont: 'Montserrat SemiBold',
    navFont: 'Montserrat Medium',
    bodyFont: 'Montserrat Regular',
};

export async function GET() {
    try {
        const settings = await prisma.siteSetting.upsert({
            where: { id: 1 },
            update: {},
            create: DEFAULT_SETTINGS,
        });
        return NextResponse.json({ settings });
    } catch (error) {
        console.error('GET /api/admin/settings error:', error);
        return NextResponse.json({ error: 'Error loading settings' }, { status: 500 });
    }
}

export async function PATCH(req: Request) {
    try {
        const body = await req.json();

        const data = {
            buttonColor:
                typeof body.buttonColor === 'string' && body.buttonColor.trim()
                    ? body.buttonColor.trim()
                    : DEFAULT_SETTINGS.buttonColor,
            buttonTextColor:
                typeof body.buttonTextColor === 'string' && body.buttonTextColor.trim()
                    ? body.buttonTextColor.trim()
                    : DEFAULT_SETTINGS.buttonTextColor,
            accentColor:
                typeof body.accentColor === 'string' && body.accentColor.trim()
                    ? body.accentColor.trim()
                    : DEFAULT_SETTINGS.accentColor,
            headingFont:
                typeof body.headingFont === 'string' && body.headingFont.trim()
                    ? body.headingFont.trim()
                    : DEFAULT_SETTINGS.headingFont,
            largeTextFont:
                typeof body.largeTextFont === 'string' && body.largeTextFont.trim()
                    ? body.largeTextFont.trim()
                    : DEFAULT_SETTINGS.largeTextFont,
            navFont:
                typeof body.navFont === 'string' && body.navFont.trim()
                    ? body.navFont.trim()
                    : DEFAULT_SETTINGS.navFont,
            bodyFont:
                typeof body.bodyFont === 'string' && body.bodyFont.trim()
                    ? body.bodyFont.trim()
                    : DEFAULT_SETTINGS.bodyFont,
        };

        const settings = await prisma.siteSetting.upsert({
            where: { id: 1 },
            update: data,
            create: { id: 1, ...data },
        });

        revalidateTag('site-settings', 'max');
        revalidatePath('/', 'layout');

        return NextResponse.json({ settings });
    } catch (error) {
        console.error('PATCH /api/admin/settings error:', error);
        return NextResponse.json({ error: 'Error saving settings' }, { status: 500 });
    }
}