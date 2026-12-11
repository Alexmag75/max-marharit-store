// import path from 'path';
// import fs from 'fs/promises';
// import { prisma } from '@/lib/prisma';
//
// function isSafeLocalUploadUrl(url: string | null | undefined): url is string {
//     if (!url || typeof url !== 'string') return false;
//     if (!url.startsWith('/uploads/')) return false;
//     if (url.includes('..') || url.includes('\\')) return false;
//     return true;
// }
//
// export async function removeUnusedLocalUploads(candidateUrls: Array<string | null | undefined>) {
//     const uniqueCandidates = Array.from(
//         new Set(candidateUrls.filter(isSafeLocalUploadUrl))
//     );
//     if (uniqueCandidates.length === 0) return;
//
//     const [products, productImages, categories] = await Promise.all([
//         prisma.product.findMany({
//             select: { coverImage: true },
//         }),
//         prisma.productImage.findMany({
//             select: { url: true },
//         }),
//         prisma.category.findMany({
//             select: { coverUrl: true },
//         }),
//     ]);
//
//     const usedUrls = new Set<string>();
//     for (const p of products) {
//         if (isSafeLocalUploadUrl(p.coverImage)) usedUrls.add(p.coverImage);
//     }
//     for (const img of productImages) {
//         if (isSafeLocalUploadUrl(img.url)) usedUrls.add(img.url);
//     }
//     for (const c of categories) {
//         if (isSafeLocalUploadUrl(c.coverUrl)) usedUrls.add(c.coverUrl);
//     }
//
//     const publicRoot = path.resolve(process.cwd(), 'public');
//
//     for (const url of uniqueCandidates) {
//         if (usedUrls.has(url)) continue;
//
//         const relativePath = url.replace(/^\/+/, '');
//         const fullPath = path.resolve(publicRoot, relativePath);
//
//         const uploadsRoot = path.resolve(publicRoot, 'uploads');
//         if (!fullPath.startsWith(uploadsRoot + path.sep)) continue;
//
//         try {
//             await fs.unlink(fullPath);
//         } catch (err: unknown) {
//             const code = (err as { code?: string })?.code;
//             if (code !== 'ENOENT') {
//                 console.error(`Failed to delete local upload ${url}:`, err);
//             }
//         }
//     }
// }