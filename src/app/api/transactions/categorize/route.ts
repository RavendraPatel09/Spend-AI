import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { getUserCategories } from '@/lib/categories';
import { categorizeTransaction } from '@/lib/categorizer';

export async function POST() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [categories, userRules] = await Promise.all([
    getUserCategories(userId),
    prisma.categoryRule.findMany({
      where: { userId },
      include: { category: { select: { slug: true } } },
    }),
  ]);

  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const otherCategory = catBySlug.get('other');

  if (!otherCategory) {
    return NextResponse.json({ updatedCount: 0 });
  }

  const uncategorized = await prisma.transaction.findMany({
    where: { userId, categoryId: otherCategory.id },
    take: 200,
  });

  const rules = userRules.map((r) => ({ pattern: r.pattern, categorySlug: r.category.slug }));
  const availableSlugs = categories.map((c) => c.slug);

  let updatedCount = 0;
  for (const tx of uncategorized) {
    const result = await categorizeTransaction({
      description: tx.description,
      merchant: tx.merchant,
      type: tx.type,
      rules,
      availableSlugs,
    });
    const nextCat = catBySlug.get(result.categorySlug);
    if (nextCat && nextCat.id !== tx.categoryId) {
      await prisma.transaction.update({
        where: { id: tx.id },
        data: { categoryId: nextCat.id, aiCategorized: true },
      });
      updatedCount += 1;
    }
  }

  return NextResponse.json({ updatedCount, scannedCount: uncategorized.length });
}
