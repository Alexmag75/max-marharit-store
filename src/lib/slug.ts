import { prisma } from '@/lib/prisma';

const translitMap: Record<string, string> = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
    з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
    п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
    і: 'i', ї: 'yi', є: 'ye', ґ: 'g',
};

export function slugify(text: string): string {
    const lower = text.toLowerCase().trim();
    let result = '';
    for (const ch of lower) {
        if (translitMap[ch] !== undefined) {
            result += translitMap[ch];
        } else if (/[a-z0-9]/.test(ch)) {
            result += ch;
        } else {
            result += '-';
        }
    }
    return result.replace(/-+/g, '-').replace(/^-|-$/g, '') || 'product';
}

export async function generateUniqueSlug(title: string, excludeId?: number): Promise<string> {
    const base = slugify(title);
    let candidate = base;
    let counter = 1;

    while (true) {
        const existing = await prisma.product.findUnique({
            where: { slug: candidate },
            select: { id: true },
        });

        if (!existing || existing.id === excludeId) {
            return candidate;
        }

        counter += 1;
        candidate = `${base}-${counter}`;
    }
}