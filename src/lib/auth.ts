import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const secretKey = process.env.JWT_SECRET || 'fallback-dev-secret-key-change-in-env';
const encodedKey = new TextEncoder().encode(secretKey);

export const ADMIN_COOKIE_NAME = 'marharit_admin_session';

export async function createAdminToken(login: string) {
    return new SignJWT({ login, role: 'admin' })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('7d')
        .sign(encodedKey);
}

export async function verifyAdminToken(token: string) {
    try {
        const { payload } = await jwtVerify(token, encodedKey);
        return payload;
    } catch {
        return null;
    }
}

// export async function isAdminAuthenticated() {
//     const cookieStore = await cookies();
//     const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
//     if (!token) return false;
//     const payload = await verifyAdminToken(token);
//     return Boolean(payload);
// }