import { unstable_cache } from 'next/cache';
import React from 'react';
import { prisma } from '@/lib/prisma';
import AboutView, { AboutPageData } from '@/components/AboutView';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const DEFAULT_ABOUT_DATA: AboutPageData = {
    title: 'ABOUT ME',
    bio: '',
    coverUrl: '/images/about-cover.jpg',
    projectsLbl: 'SELECTED PROJECTS',
    portfolioLbl: 'VIEW FULL PORTFOLIO',
    portfolioUrl: 'https://www.artstation.com/',
    projects: [],
};

const getCachedAboutPage = unstable_cache(
    async () => {
        try {
            return await prisma.aboutPage.findUnique({
                where: { id: 1 },
                include: {
                    projects: {
                        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
                    },
                },
            });
        } catch {
            return null;
        }
    },
    ['about-page-id-1'],
    {
        tags: ['about-page'],
        revalidate: 3600,
    }
);

export default async function AboutPage() {
    const dbPage = await getCachedAboutPage();

    const data: AboutPageData = dbPage
        ? {
            title: dbPage.title,
            bio: dbPage.bio,
            coverUrl: dbPage.coverUrl,
            projectsLbl: dbPage.projectsLbl,
            portfolioLbl: dbPage.portfolioLbl,
            portfolioUrl: dbPage.portfolioUrl,
            projects: dbPage.projects.map((p) => ({
                id: p.id,
                title: p.title,
                imageUrl: p.imageUrl,
                sortOrder: p.sortOrder,
            })),
        }
        : DEFAULT_ABOUT_DATA;

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">
                <AboutView data={data} />
            </main>
            <Footer />
        </div>
    );
}