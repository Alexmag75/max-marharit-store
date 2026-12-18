'use client';

import React, { useEffect, useState } from 'react';
import StatsProductsTable, {
    type StatsCategoryOption,
    type StatsProductRow,
} from '@/components/StatsProductsTable';

export interface StoreStatItem {
    storeName: string;
    clicks: number;
    linksCount: number;
    productsCount: number;
}

export interface CategoryStatItem {
    id: number;
    title: string;
    productsCount: number;
    viewsCount: number;
}

export interface StatsPayload {
    availableYears: number[];
    totalProductViews: number;
    totalStoreClicks: number;
    totalProductsCount: number;
    storeStats: StoreStatItem[];
    categoryStats: CategoryStatItem[];
    productRows: StatsProductRow[];
}

interface StatsDashboardClientProps {
    initialData: StatsPayload;
    categoryOptions: StatsCategoryOption[];
}

type PeriodMode = 'all' | 'year' | 'month';

const MONTHS = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
];

export default function StatsDashboardClient({
                                                 initialData,
                                                 categoryOptions,
                                             }: StatsDashboardClientProps) {
    const now = new Date();
    const defaultYear = initialData.availableYears[0] || now.getUTCFullYear();
    const defaultMonth = now.getUTCMonth() + 1;

    const [period, setPeriod] = useState<PeriodMode>('all');
    const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
    const [selectedMonth, setSelectedMonth] = useState<number>(defaultMonth);
    const [filteredData, setFilteredData] = useState<StatsPayload>(initialData);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const data = period === 'all' ? initialData : filteredData;

    useEffect(() => {
        if (period === 'all') {
            return;
        }

        let cancelled = false;

        async function loadFilteredStats() {
            setLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams({
                    period,
                    year: String(selectedYear),
                });
                if (period === 'month') {
                    params.set('month', String(selectedMonth));
                }

                const res = await fetch(`/api/admin/stats?${params.toString()}`);
                const json = await res.json();
                if (!cancelled) {
                    if (!res.ok) {
                        setError(json.error || 'Failed to load statistics for the period');
                    } else {
                        setFilteredData(json);
                    }
                }
            } catch {
                if (!cancelled) {
                    setError('Network error while loading statistics');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadFilteredStats();

        return () => {
            cancelled = true;
        };
    }, [period, selectedYear, selectedMonth]);

    const periodBadgeText = (() => {
        if (period === 'all') return 'All-time';
        if (period === 'year') return `For ${selectedYear} year`;
        const monthLabel = MONTHS.find((m) => m.value === selectedMonth)?.label || '';
        return `For ${monthLabel.toLowerCase()} ${selectedYear}`;
    })();

    return (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold uppercase tracking-wider">Статистика</h1>
                    <p className="text-xs text-neutral-400 mt-1">
                        Период: <span className="text-white font-semibold">{periodBadgeText}</span>
                    </p>
                </div>

                <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-2 flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-md border border-neutral-800">
                        {(
                            [
                                { id: 'all', label: 'All-time' },
                                { id: 'year', label: 'Year' },
                                { id: 'month', label: 'Month' },
                            ] as const
                        ).map((tab) => {
                            const active = period === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setPeriod(tab.id)}
                                    style={
                                        active
                                            ? {
                                                backgroundColor: 'var(--btn-color, #38BDF8)',
                                                color: 'var(--btn-text-color, #FFFFFF)',
                                            }
                                            : undefined
                                    }
                                    className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                                        active
                                            ? ''
                                            : 'text-neutral-400 hover:text-white'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {period === 'month' && (
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            aria-label="Select a month"
                            className="bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-1.5 text-xs font-semibold text-white outline-none cursor-pointer"
                        >
                            {MONTHS.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                    )}

                    {(period === 'year' || period === 'month') && (
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            aria-label="Select a year"
                            className="bg-[#121215] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3 py-1.5 text-xs font-semibold text-white outline-none cursor-pointer"
                        >
                            {data.availableYears.map((yr) => (
                                <option key={yr} value={yr}>
                                    {yr}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3 rounded-lg">
                    {error}
                </div>
            )}

            <div className={`space-y-10 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-5">
                        <div className="text-xs uppercase tracking-widest text-neutral-400">
                            Card views
                        </div>
                        <div className="text-3xl font-extrabold text-white mt-2">
                            {data.totalProductViews}
                        </div>
                    </div>
                    <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-5">
                        <div className="text-xs uppercase tracking-widest text-neutral-400">
                            Visits to stores
                        </div>
                        <div className="text-3xl font-extrabold text-[var(--btn-color,#38BDF8)] mt-2">
                            {data.totalStoreClicks}
                        </div>
                    </div>
                    <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-5">
                        <div className="text-xs uppercase tracking-widest text-neutral-400">
                            Total items
                        </div>
                        <div className="text-3xl font-extrabold text-white mt-2">
                            {data.totalProductsCount}
                        </div>
                    </div>
                </div>

                <section className="space-y-3">
                    <h2 className="text-base font-bold uppercase tracking-wider">
                        Navigating between stores
                    </h2>
                    {data.storeStats.length === 0 ? (
                        <div className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-6 text-center text-neutral-500 text-sm">
                            Links to stores have not been added yet
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {data.storeStats.map((st) => {
                                const share =
                                    data.totalStoreClicks > 0
                                        ? Math.round((st.clicks / data.totalStoreClicks) * 100)
                                        : 0;
                                return (
                                    <div
                                        key={st.storeName}
                                        className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-5 flex flex-col justify-between gap-3"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="font-bold text-white">{st.storeName}</div>
                                                <div className="text-xs text-neutral-400 mt-0.5">
                                                    Products: {st.productsCount} · Buttons: {st.linksCount}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-extrabold text-[var(--btn-color,#38BDF8)]">
                                                    {st.clicks}
                                                </div>
                                                <div className="text-[11px] text-neutral-400">
                                                    {share}% from clicks
                                                </div>
                                            </div>
                                        </div>

                                        <div className="w-full h-1.5 bg-[#121215] rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-[var(--btn-color,#38BDF8)] transition-all"
                                                style={{ width: `${share}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="space-y-3">
                    <h2 className="text-base font-bold uppercase tracking-wider">
                        Visits by category
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {data.categoryStats.map((cat) => (
                            <div
                                key={cat.id}
                                className="bg-[#1A1A1E] border border-neutral-800 rounded-lg p-5 flex items-center justify-between"
                            >
                                <div>
                                    <div className="font-bold text-white">{cat.title}</div>
                                    <div className="text-xs text-neutral-400 mt-0.5">
                                        Products: {cat.productsCount}
                                    </div>
                                </div>
                                <div className="text-2xl font-extrabold text-[var(--btn-color,#38BDF8)]">
                                    {cat.viewsCount}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <StatsProductsTable
                    products={data.productRows}
                    categories={categoryOptions}
                    pageSize={10}
                />
            </div>
        </main>
    );
}