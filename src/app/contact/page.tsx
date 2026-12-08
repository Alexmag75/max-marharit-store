import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import ContactView, { type ContactSocialItem } from '@/components/ContactView';
import Footer from '@/components/Footer';

const getCachedContactPage = unstable_cache(
    async () => {
        try {
            return await prisma.contactPage.findUnique({
                where: { id: 1 },
                include: { socials: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } },
            });
        } catch {
            return null;
        }
    },
    ['contact-page-id-1'],
    {
        tags: ['contact-page', 'footer-links'],
        revalidate: 3600,
    }
);

export default async function ContactPage() {
    let contactData: {
        title: string;
        emailLabel: string;
        email: string;
        socialLabel: string;
        socials: ContactSocialItem[];
    } = {
        title: 'CONTACT',
        emailLabel: 'EMAIL',
        email: 'maxmarharit@gmail.com',
        socialLabel: 'SOCIAL MEDIA',
        socials: [
            { id: 1, platform: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/', iconUrl: null, sortOrder: 0 },
            { id: 2, platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/', iconUrl: null, sortOrder: 1 },
            { id: 3, platform: 'artstation', label: 'ArtStation', url: 'https://www.artstation.com/', iconUrl: null, sortOrder: 2 },
            { id: 4, platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/', iconUrl: null, sortOrder: 3 },
        ],
    };

    try {
        const dbContact = await getCachedContactPage();

        if (dbContact) {
            contactData = {
                title: dbContact.title || 'CONTACT',
                emailLabel: dbContact.emailLabel || 'EMAIL',
                email: dbContact.email || 'maxmarharit@gmail.com',
                socialLabel: dbContact.socialLabel || 'SOCIAL MEDIA',
                socials: dbContact.socials.map((item) => ({
                    id: item.id,
                    platform: item.platform,
                    label: item.label ?? null,
                    url: item.url,
                    iconUrl: item.iconUrl ?? null,
                    sortOrder: item.sortOrder,
                })),
            };
        }
    } catch {

    }

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1 flex flex-col justify-center">
                <ContactView data={contactData} />
            </main>
            <Footer />
        </div>
    );
}