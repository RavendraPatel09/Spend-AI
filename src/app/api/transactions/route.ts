import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { createTransactionSchema } from '@/lib/validation';
import { getMonthBounds, toMonthKey } from '@/lib/format';
import { getUserCategories } from '@/lib/categories';
import { categorizeTransaction } from '@/lib/categorizer';
import { extractMerchantFromDescription } from '@/lib/csv-parser';
import { syncUserBudgetAlerts } from '@/lib/budgets';

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month');
  const categoryId = searchParams.get('categoryId');
  const search = searchParams.get('search')?.trim();
  const limitParam = Number(searchParams.get('limit') ?? 100);
  const take = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 500) : 100;

  const where: Record<string, unknown> = { userId };

  if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    const { start, end } = getMonthBounds(month);
    where.date = { gte: start, lt: end };
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }
  if (search) {
    where.OR = [
      { description: { contains: search, mode: 'insensitive' } },
      { merchant: { contains: search, mode: 'insensitive' } },
      { notes: { contains: search, mode: 'insensitive' } },
    ];
  }

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      category: { select: { id: true, name: true, slug: true, color: true, icon: true } },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take,
  });

  return NextResponse.json({
    transactions: transactions.map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
      date: tx.date.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createTransactionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const categories = await getUserCategories(userId);
    const catById = new Map(categories.map((c) => [c.id, c]));
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));

    const merchant =
      parsed.data.merchant && parsed.data.merchant.length > 0
        ? parsed.data.merchant
        : extractMerchantFromDescription(parsed.data.description);

    let categoryId = parsed.data.categoryId;
    let aiCategorized = false;

    if (!categoryId || !catById.has(categoryId)) {
      const userRules = await prisma.categoryRule.findMany({
        where: { userId },
        include: { category: { select: { slug: true } } },
      });

      const result = await categorizeTransaction({
        description: parsed.data.description,
        merchant,
        type: parsed.data.type,
        rules: userRules.map((r) => ({ pattern: r.pattern, categorySlug: r.category.slug })),
        availableSlugs: categories.map((c) => c.slug),
      });

      const resolved = catBySlug.get(result.categorySlug) ?? catBySlug.get('other') ?? categories[0];
      categoryId = resolved.id;
      aiCategorized = result.aiCategorized;
    }

    const txDate = new Date(parsed.data.date);
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        categoryId,
        date: txDate,
        description: parsed.data.description,
        merchant,
        amount: parsed.data.amount,
        type: parsed.data.type,
        notes: parsed.data.notes ?? null,
        source: 'MANUAL',
        aiCategorized,
      },
      include: {
        category: { select: { id: true, name: true, slug: true, color: true, icon: true } },
      },
    });

    if (transaction.type === 'EXPENSE') {
      await syncUserBudgetAlerts(userId, toMonthKey(txDate));
    }

    return NextResponse.json(
      {
        transaction: {
          ...transaction,
          amount: Number(transaction.amount),
          date: transaction.date.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error('Create transaction error:', err);
    return NextResponse.json({ error: 'Unable to create transaction' }, { status: 500 });
  }
}
