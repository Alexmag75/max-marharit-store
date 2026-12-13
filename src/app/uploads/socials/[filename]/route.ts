import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

const MIME_TYPES: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
};

const SOCIALS_UPLOAD_DIR = path.resolve(
    process.cwd(),
    'public',
    'uploads',
    'socials'
);

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ filename: string }> }
) {
    try {
        const { filename } = await context.params;
        const safeName = path.basename(filename);

        if (!safeName || safeName !== filename) {
            return new NextResponse('Not Found', { status: 404 });
        }

        const ext = path.extname(safeName).toLowerCase();
        const contentType = MIME_TYPES[ext];

        if (!contentType) {
            return new NextResponse('Not Found', { status: 404 });
        }

        const filePath = path.resolve(SOCIALS_UPLOAD_DIR, safeName);
        if (!filePath.startsWith(SOCIALS_UPLOAD_DIR + path.sep)) {
            return new NextResponse('Forbidden', { status: 403 });
        }

        const fileBuffer = await fs.readFile(filePath);

        return new NextResponse(fileBuffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    } catch (error: unknown) {
        const code =
            error && typeof error === 'object' && 'code' in error
                ? String((error as { code?: unknown }).code)
                : '';
        if (code === 'ENOENT') {
            return new NextResponse('Not Found', { status: 404 });
        }
        console.error('GET /uploads/socials/[filename] error:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}