import React, { Suspense } from 'react';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdminSidebar from '@/components/admin/AdminSidebar';

import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Admin',
    robots: {
        index: false,
        follow: false,
        nocache: true,
    },
};

async function AdminSidebarSection() {
    await connection();

    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const isAuthenticated = token ? Boolean(await verifyAdminToken(token)) : false;

    if (!isAuthenticated) {
        return null;
    }

    const productsCount = await prisma.product.count().catch(() => undefined);
    return <AdminSidebar productsCount={productsCount} />;
}

export default function AdminLayout({
                                        children,
                                    }: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />

            <div className="flex-1 flex flex-col md:flex-row">
                <Suspense
                    fallback={
                        <aside className="w-full md:w-64 shrink-0 bg-[#16161A] border-b md:border-b-0 md:border-r border-neutral-800 p-5 text-xs text-neutral-500">
                            Loading menu...
                        </aside>
                    }
                >
                    <AdminSidebarSection />
                </Suspense>

                <div className="flex-1 flex flex-col min-w-0">{children}</div>
            </div>

            <Footer />
        </div>
    );
}
