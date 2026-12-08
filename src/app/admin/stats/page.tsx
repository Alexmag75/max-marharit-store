import { Suspense } from 'react';
import { connection } from 'next/server';
import StatsDashboardClient from '@/components/admin/StatsDashboardClient';
import { getAllTimeStats } from '@/lib/stats-service';

async function StatsContent() {
    await connection();
    const { initialData, categoryOptions } = await getAllTimeStats();

    return (
        <div className="min-h-screen bg-[var(--bg-color,#121215)] text-white flex flex-col md:flex-row">
            <StatsDashboardClient
                initialData={initialData}
                categoryOptions={categoryOptions}
            />
        </div>
    );
}

export default function AdminStatsPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-[var(--bg-color,#121215)] text-neutral-400 flex items-center justify-center text-sm uppercase tracking-wider">
                    Loading statistics...
                </div>
            }
        >
            <StatsContent />
        </Suspense>
    );
}