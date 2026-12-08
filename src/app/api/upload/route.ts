import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

const MIME_TO_EXT: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/avif': '.avif',
    'image/svg+xml': '.svg',
};

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg']);
const ALLOWED_FOLDERS = new Set(['products', 'category']);

function resolveExtension(file: File): string | null {
    const rawExt = path.extname(file.name || '').toLowerCase();
    if (rawExt && ALLOWED_EXTS.has(rawExt)) {
        return rawExt === '.jpeg' ? '.jpg' : rawExt;
    }
    const mimeExt = MIME_TO_EXT[(file.type || '').toLowerCase()];
    return mimeExt || null;
}

function resolveFolder(rawFolder: FormDataEntryValue | null): 'products' | 'category' {
    if (typeof rawFolder === 'string') {
        const normalized = rawFolder.trim().toLowerCase();
        if (ALLOWED_FOLDERS.has(normalized)) {
            return normalized as 'products' | 'category';
        }
    }
    return 'products';
}

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const files = formData.getAll('files') as File[];

        if (!files || files.length === 0) {
            return NextResponse.json({ error: 'No files selected' }, { status: 400 });
        }

        const folder = resolveFolder(formData.get('folder'));
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
        await fs.mkdir(uploadDir, { recursive: true });

        const uploadedUrls: string[] = [];

        for (const file of files) {
            if (!file.type.startsWith('image/')) continue;

            const ext = resolveExtension(file);
            if (!ext) continue;

            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);

            const fileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
            const filePath = path.join(uploadDir, fileName);

            await fs.writeFile(filePath, buffer);
            uploadedUrls.push(`/api/upload/${folder}/${fileName}`);
        }

        return NextResponse.json({ urls: uploadedUrls });
    } catch (err) {
        console.error('Upload error:', err);
        return NextResponse.json({ error: 'Error loading images' }, { status: 500 });
    }
}