import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const categories = [
        { slug: 'tutorials', title: 'Tutorials', coverImage: '/images/cat-tutorials.jpg' },
        { slug: 'kitbashes', title: 'Kitbashes', coverImage: '/images/cat-kitbashes.jpg' },
        { slug: '3d-models', title: '3d models', coverImage: '/images/cat-3dmodels.jpg' },
    ];

    for (const cat of categories) {
        await prisma.category.upsert({
            where: { slug: cat.slug },
            update: {},
            create: cat,
        });
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });