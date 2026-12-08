import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_TYPES: Record<string, string> = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 МБ

export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const file = formData.get('file');

        if (!file || !(file instanceof File)) {
            return NextResponse.json({ error: 'File not transferred' }, { status: 400 });
        }

        const ext = ALLOWED_TYPES[file.type];
        if (!ext) {
            return NextResponse.json(
                { error: 'Only supported are PNG, JPG, WebP и SVG' },
                { status: 400 }
            );
        }

        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { error: 'The icon size must not exceed 5 МБ' },
                { status: 400 }
            );
        }

        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'socials');
        await mkdir(uploadDir, { recursive: true });

        const uniqueName = `social-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
        const filePath = path.join(uploadDir, uniqueName);

        const arrayBuffer = await file.arrayBuffer();
        await writeFile(filePath, Buffer.from(arrayBuffer));

        return NextResponse.json({ iconUrl: `/uploads/socials/${uniqueName}` });
    } catch (error) {
        console.error('POST /api/admin/upload-social-icon error:', error);
        return NextResponse.json({ error: 'Error loading icon' }, { status: 500 });
    }
}