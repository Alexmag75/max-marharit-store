import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createAdminToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        const { login, password } = await req.json();

        const validLogin = process.env.ADMIN_LOGIN || 'admin';
        const validPassword = process.env.ADMIN_PASSWORD || 'admin123';

        if (login !== validLogin || password !== validPassword) {
            return NextResponse.json({ error: 'Incorrect login or password' }, { status: 401 });
        }

        const token = await createAdminToken(login);
        const response = NextResponse.json({ ok: true });

        const isHttps =
            req.nextUrl.protocol === 'https:' ||
            req.headers.get('x-forwarded-proto') === 'https';

        response.cookies.set(ADMIN_COOKIE_NAME, token, {
            httpOnly: true,
            secure: isHttps,
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 31,
        });

        return response;
    } catch {
        return NextResponse.json({ error: 'Server error during login' }, { status: 500 });
    }
}