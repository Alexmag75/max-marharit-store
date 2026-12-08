import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FaqAccordion from '@/components/FaqAccordion';

const DEFAULT_FAQ_TEXT = `Q: How do I purchase a model, kitbash set, or tutorial?
A: Open the product page for the item you want and click the store button — this will take you to the purchase page.

Q: Do I need to register on the site to browse the catalog?
A: No, you can freely browse categories, galleries, and product descriptions without registering.

Q: In what formats are the models and kitbash sets provided?
A: The specific file formats and software versions are listed directly on each product page.`;

async function FaqContent() {
    const page = await prisma.sitePage.findUnique({ where: { slug: 'faq' } });
    const title = page?.title || 'FAQ';
    const rawContent = page?.content || DEFAULT_FAQ_TEXT;

    return (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-8 py-12 sm:py-14 space-y-8">
            <div className="space-y-2">
                <p className="text-sm sm:text-base uppercase tracking-widest text-[var(--btn-color,#38BDF8)] font-bold">
                    Answers & Details
                </p>
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                    {title}
                </h1>
            </div>

            <div className="bg-[#1A1A1E] border border-neutral-800 rounded-2xl p-6 sm:p-10 text-base sm:text-lg leading-relaxed [&_button]:text-lg sm:[&_button]:text-xl [&_p]:text-base sm:[&_p]:text-lg">
                <FaqAccordion rawContent={rawContent} />
            </div>
        </main>
    );
}

export default function FaqPage() {
    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />
            <Suspense
                fallback={
                    <main className="flex-1 max-w-6xl w-full mx-auto px-6 sm:px-8 py-12 text-neutral-400 text-base sm:text-lg">
                        Loading questions...
                    </main>
                }
            >
                <FaqContent />
            </Suspense>
            <Footer />
        </div>
    );
}