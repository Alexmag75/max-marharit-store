import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE_NAME, verifyAdminToken } from '@/lib/auth';
import AdminDashboard from '@/components/admin/AdminDashboard';

async function AdminContent() {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const isValid = token ? await verifyAdminToken(token) : null;

    if (!isValid) {
        redirect('/admin/login');
    }

    const [categories, products, pages] = await Promise.all([
        prisma.category.findMany({ orderBy: { id: 'asc' } }),
        prisma.product.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                category: true,
                images: { orderBy: { order: 'asc' } },
                storeLinks: { orderBy: { id: 'asc' } },
            },
        }),
        prisma.sitePage.findMany(),
    ]);

    return (
        <AdminDashboard
            categories={categories}
            initialProducts={products}
            initialPages={pages}
        />
    );
}

export default function AdminPage() {
    return (
        <Suspense
            fallback={
                <div className="flex-1 bg-[var(--bg-color,#121215)] text-neutral-400 flex items-center justify-center text-sm uppercase tracking-wider">
                    Loading the admin panel...
                </div>
            }
        >
            <AdminContent />
        </Suspense>
    );
}