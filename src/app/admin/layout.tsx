import React, { Suspense } from 'react';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdminSidebar from '@/components/admin/AdminSidebar';

async function SidebarWithCount() {
    const productsCount = await prisma.product.count().catch(() => undefined);
    return <AdminSidebar productsCount={productsCount} />;
}

export default async function AdminLayout({
                                              children,
                                          }: {
    children: React.ReactNode;
}) {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const isAuthenticated = token ? Boolean(await verifyAdminToken(token)) : false;

    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col justify-between">
            <Header />

            <div className="flex-1 flex flex-col md:flex-row">
                {isAuthenticated && (
                    <Suspense
                        fallback={
                            <aside className="w-full md:w-64 shrink-0 bg-[#16161A] border-b md:border-b-0 md:border-r border-neutral-800 p-5 text-xs text-neutral-500">
                                Loading menu...
                            </aside>
                        }
                    >
                        <SidebarWithCount />
                    </Suspense>
                )}

                <div className="flex-1 flex flex-col min-w-0">{children}</div>
            </div>

            <Footer />
        </div>
    );
}