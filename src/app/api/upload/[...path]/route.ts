import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'public', 'uploads');

const MIME_TYPES: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
};

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    const { path: segments } = await context.params;
    const safeSegments = (segments || []).filter(
        (seg) => seg && seg !== '.' && seg !== '..'
    );

    const filePath = path.resolve(UPLOAD_ROOT, ...safeSegments);
    if (!filePath.startsWith(UPLOAD_ROOT + path.sep)) {
        return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
    }

    try {
        const buffer = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        return new NextResponse(buffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=3600',
            },
        });
    } catch {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
}