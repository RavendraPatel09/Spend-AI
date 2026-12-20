import { prisma } from './db';
import { DEFAULT_CATEGORIES } from './constants';

export async function ensureDefaultCategories() {
  const existing = await prisma.category.findMany({
    where: { isDefault: true, userId: null },
    select: { slug: true },
  });

  const existingSlugs = new Set(existing.map((c) => c.slug));
  const missing = DEFAULT_CATEGORIES.filter((c) => !existingSlugs.has(c.slug));

  if (missing.length > 0) {
    await prisma.category.createMany({
      data: missing.map((cat) => ({
        name: cat.name,
        slug: cat.slug,
        color: cat.color,
        icon: cat.icon,
        isDefault: true,
        userId: null,
      })),
      skipDuplicates: true,
    });
  }
}

export async function getUserCategories(userId: string) {
  await ensureDefaultCategories();
  return prisma.category.findMany({
    where: {
      OR: [{ userId: null, isDefault: true }, { userId }],
    },
    orderBy: [{ name: 'asc' }],
  });
}
