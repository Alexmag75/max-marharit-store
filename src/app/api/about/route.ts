import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';

const DEFAULT_BIO = `Hey! My name is Max Marharit, and I'm a 3D concept designer with over 10 years of experience and a passion for hard-surface design.

I help clients solve design challenges by creating clean, precise 3D concepts and high-quality renders that clearly communicate their ideas.

My work focuses on hard-surface concept design, and I've worked on projects across a wide range of industries, including entertainment, industrial, military, and medical.`;

async function getOrCreateAbout() {
    let page = await prisma.aboutPage.findUnique({
        where: { id: 1 },
        include: { projects: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
    });

    if (!page) {
        page = await prisma.aboutPage.create({
            data: {
                id: 1,
                title: 'ABOUT ME',
                bio: DEFAULT_BIO,
                coverUrl: '/images/about-cover.jpg',
                projectsLbl: 'SELECTED PROJECTS',
                portfolioLbl: 'VIEW FULL PORTFOLIO',
                portfolioUrl: 'https://www.artstation.com/',
            },
            include: { projects: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
        });
    }

    return page;
}

export async function GET() {
    try {
        const data = await getOrCreateAbout();
        return NextResponse.json(data);
    } catch (error) {
        console.error('GET /api/about error:', error);
        return NextResponse.json({ error: 'Failed to load About page' }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const body = await req.json();

        const updated = await prisma.aboutPage.upsert({
            where: { id: 1 },
            update: {
                title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'ABOUT ME',
                bio: typeof body.bio === 'string' ? body.bio : DEFAULT_BIO,
                coverUrl:
                    typeof body.coverUrl === 'string' && body.coverUrl.trim()
                        ? body.coverUrl.trim()
                        : '/images/about-cover.jpg',
                projectsLbl:
                    typeof body.projectsLbl === 'string' && body.projectsLbl.trim()
                        ? body.projectsLbl.trim()
                        : 'SELECTED PROJECTS',
                portfolioLbl:
                    typeof body.portfolioLbl === 'string' && body.portfolioLbl.trim()
                        ? body.portfolioLbl.trim()
                        : 'VIEW FULL PORTFOLIO',
                portfolioUrl:
                    typeof body.portfolioUrl === 'string' && body.portfolioUrl.trim()
                        ? body.portfolioUrl.trim()
                        : '#',
            },
            create: {
                id: 1,
                title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'ABOUT ME',
                bio: typeof body.bio === 'string' ? body.bio : DEFAULT_BIO,
                coverUrl:
                    typeof body.coverUrl === 'string' && body.coverUrl.trim()
                        ? body.coverUrl.trim()
                        : '/images/about-cover.jpg',
                projectsLbl:
                    typeof body.projectsLbl === 'string' && body.projectsLbl.trim()
                        ? body.projectsLbl.trim()
                        : 'SELECTED PROJECTS',
                portfolioLbl:
                    typeof body.portfolioLbl === 'string' && body.portfolioLbl.trim()
                        ? body.portfolioLbl.trim()
                        : 'VIEW FULL PORTFOLIO',
                portfolioUrl:
                    typeof body.portfolioUrl === 'string' && body.portfolioUrl.trim()
                        ? body.portfolioUrl.trim()
                        : '#',
            },
            include: { projects: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
        });

        revalidatePath('/about');
        return NextResponse.json(updated);
    } catch (error) {
        console.error('PUT /api/about error:', error);
        return NextResponse.json({ error: 'Failed to update About page' }, { status: 500 });
    }
}