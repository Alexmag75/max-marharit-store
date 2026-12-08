'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLoginPage() {
    const router = useRouter();
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ login, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Login error');
                setLoading(false);
                return;
            }

            router.push('/admin');
            router.refresh();
        } catch {
            setError('Network error');
            setLoading(false);
        }
    };

    return (
        <div className="flex-1 bg-[var(--bg-color,#121215)] text-white flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-[#1A1A1E] border border-neutral-800 rounded-lg p-8 shadow-2xl">
                <div className="mb-6">
                    <h1 className="text-xl font-bold uppercase tracking-wider">Studio Admin</h1>
                    <p className="text-xs text-neutral-400 mt-1">Access the content management panel</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Логин
                        </label>
                        <input
                            type="text"
                            required
                            value={login}
                            onChange={(e) => setLogin(e.target.value)}
                            className="w-full bg-[var(--bg-color,#121215)] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none transition-colors"
                            placeholder="admin"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-wider text-neutral-400 mb-1.5">
                            Пароль
                        </label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-[var(--bg-color,#121215)] border border-neutral-700 focus:border-[var(--btn-color,#38BDF8)] rounded-md px-3.5 py-2.5 text-sm outline-none transition-colors"
                            placeholder="••••••••"
                        />
                    </div>

                    {error && (
                        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded px-3 py-2">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 rounded-md bg-[var(--btn-color,#38BDF8)] hover:bg-[var(--btn-color,#38BDF8)] disabled:opacity-50 text-black font-bold text-sm uppercase tracking-wider transition-colors cursor-pointer"
                    >
                        {loading ? 'Entrance...' : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    );
}