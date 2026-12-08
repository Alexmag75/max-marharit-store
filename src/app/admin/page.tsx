import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import AdminDashboard from "@/components/admin/AdminDashboard";

async function AdminContent() {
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