import { Suspense, type ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

async function RedirectToFirstCategory(): Promise<ReactNode> {
    const firstCategory = await prisma.category.findFirst({
        where: { isVisible: true },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
        select: { slug: true },
    });

    if (firstCategory) {
        redirect(`/store/${firstCategory.slug}`);
    }

    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />

            <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-20 flex items-center justify-center">
                <div className="w-full bg-[#1A1A1E] border border-neutral-800 rounded-xl p-8 sm:p-12 text-center space-y-4">
                    <p
                        className="text-xs uppercase tracking-widest font-bold"
                        style={{ color: 'var(--btn-color, #38BDF8)' }}
                    >
                        Store
                    </p>
                    <h1 className="font-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                        Categories have not been added yet
                    </h1>
                    <p className="text-neutral-400 text-sm sm:text-base max-w-md mx-auto">
                        There are currently no categories available in the store. Create the first category in the admin panel to open the storefront.
                    </p>
                    <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                        <Link
                            href="/"
                            className="px-4 py-2.5 rounded-md bg-[#121215] border border-neutral-700 hover:border-neutral-500 text-xs font-bold uppercase tracking-wider text-neutral-200 transition-colors"
                        >
                            Back to home page
                        </Link>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}

export default function StoreIndexPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-[var(--bg-color,#121215)] text-neutral-400 flex items-center justify-center text-xs uppercase tracking-widest">
                    Store loading...
                </div>
            }
        >
            <RedirectToFirstCategory />
        </Suspense>
    );
}