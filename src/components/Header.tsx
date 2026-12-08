'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const NAV_ITEMS = [
    { href: '/store', label: 'Store' },
    { href: '/about', label: 'About' },
    { href: '/faq', label: 'FAQ' },
    { href: '/contact', label: 'Contact' },
];

export default function Header() {
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        if (!menuOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [menuOpen]);

    return (
        <header className="relative w-full bg-[#0D0D0F] border-b border-neutral-800 text-white z-40">
            <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">

                <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="flex flex-col"
                >
                    <span className="font-heading text-xl font-bold tracking-wider uppercase">
                        Max Marharit
                    </span>
                    <span className="text-xs text-neutral-400 tracking-widest uppercase">
                        3D Concept Designer
                    </span>
                </Link>

                <nav className="font-nav hidden md:flex items-center gap-8 text-sm font-semibold tracking-wider">
                    {NAV_ITEMS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="hover:text-[var(--btn-color,#38BDF8)] transition-colors uppercase"
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    aria-expanded={menuOpen}
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    className="md:hidden w-10 h-10 rounded-md bg-[#16161B] border border-neutral-800 hover:border-[var(--btn-color,#38BDF8)] flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <span
                        className={`w-5 h-0.5 bg-white transition-transform duration-200 ${
                            menuOpen ? 'translate-y-2 rotate-45' : ''
                        }`}
                    />
                    <span
                        className={`w-5 h-0.5 bg-white transition-opacity duration-200 ${
                            menuOpen ? 'opacity-0' : 'opacity-100'
                        }`}
                    />
                    <span
                        className={`w-5 h-0.5 bg-white transition-transform duration-200 ${
                            menuOpen ? '-translate-y-2 -rotate-45' : ''
                        }`}
                    />
                </button>
            </div>


            {menuOpen && (
                <nav className="md:hidden border-t border-neutral-800/90 bg-[#111115] px-6 py-4 flex flex-col gap-2 font-nav text-sm font-semibold tracking-wider">
                    {NAV_ITEMS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            className="py-2.5 px-3 rounded-md text-neutral-200 hover:text-[var(--btn-color,#38BDF8)] hover:bg-white/[0.03] transition-colors uppercase"
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
            )}
        </header>
    );
}