'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export type AdminSection =
    | 'add-product'
    | 'products'
    | 'formats-software'
    | 'pages'
    | 'about'
    | 'contact'
    | 'design'
    | 'categories';

interface AdminSidebarProps {
    productsCount?: number;
}

export default function AdminSidebar({ productsCount }: AdminSidebarProps) {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const isStatsPage = pathname === '/admin/stats';
    const rawSection = searchParams.get('section');
    const activeSection: AdminSection =
        rawSection === 'products' ||
        rawSection === 'formats-software' ||
        rawSection === 'pages' ||
        rawSection === 'about' ||
        rawSection === 'design' ||
        rawSection === 'categories'||
        rawSection === 'contact'
            ? rawSection
            : 'add-product';

    const navItems: Array<{
        key: string;
        label: string;
        href: string;
        active: boolean;
        badge?: number;
    }> = [
        {
            key: 'add-product',
            label: '+ Add product',
            href: '/admin?section=add-product',
            active: !isStatsPage && activeSection === 'add-product',
        },
        {
            key: 'products',
            label: 'List of products',
            href: '/admin?section=products',
            active: !isStatsPage && activeSection === 'products',
            badge: productsCount,
        },
        {
            key: 'categories',
            label: 'Categories',
            href: '/admin?section=categories',
            active: !isStatsPage && activeSection === 'categories',
        },
        {
            key: 'formats-software',
            label: 'Formats and software',
            href: '/admin?section=formats-software',
            active: !isStatsPage && activeSection === 'formats-software',
        },
        {
            key: 'stats',
            label: 'Statistics',
            href: '/admin/stats',
            active: isStatsPage,
        },
        {
            key: 'contact',
            label: 'Contact',
            href: '/admin?section=contact',
            active: !isStatsPage && activeSection === 'contact',
        },
        {
            key: 'pages',
            label: 'FAQ',
            href: '/admin?section=pages',
            active: !isStatsPage && activeSection === 'pages',
        },
        {
            key: 'about',
            label: 'About',
            href: '/admin?section=about',
            active: !isStatsPage && activeSection === 'about',
        },
        {
            key: 'design',
            label: 'Design',
            href: '/admin?section=design',
            active: !isStatsPage && activeSection === 'design',
        }
    ];

    return (
        <aside className="w-full md:w-64 shrink-0 bg-[#16161A] border-b md:border-b-0 md:border-r border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-6">
            <div className="space-y-5">
                <div className="px-2">
                    <p className="text-[11px] uppercase tracking-widest text-[var(--btn-color,#38BDF8)] font-bold">
                        Admin Panel
                    </p>
                    <p className="text-sm font-bold text-white mt-0.5">Store management</p>
                </div>

                <nav className="flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    {navItems.map((item) => (
                        <Link
                            key={item.key}
                            href={item.href}
                            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                                item.active
                                    ? 'bg-[var(--btn-color,#38BDF8)] text-[var(--btn-text-color)] font-bold shadow-sm shadow-[var(--btn-color,#38BDF8)]/20'
                                    : 'text-neutral-300 hover:bg-[#202026] hover:text-white'
                            }`}
                        >
                            <span>{item.label}</span>
                            {typeof item.badge === 'number' && (
                                <span
                                    className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                                        item.active
                                            ? 'bg-black/15 text-[var(--btn-text-color)]'
                                            : 'bg-neutral-800 text-neutral-300'
                                    }`}
                                >
                                    {item.badge}
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>
            </div>

            <div className="hidden md:block px-2 pt-4 border-t border-neutral-800/80 text-xs text-neutral-500">
                <Link href="/" className="hover:text-[var(--btn-color,#38BDF8)] transition-colors">
                    ← To the main showcase
                </Link>
            </div>
        </aside>
    );
}