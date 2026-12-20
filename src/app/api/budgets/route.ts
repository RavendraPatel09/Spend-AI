import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { upsertBudgetSchema } from '@/lib/validation';
import { currentMonthKey, getMonthBounds } from '@/lib/format';
import { computeBudgetProgress, syncUserBudgetAlerts } from '@/lib/budgets';

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawMonth = searchParams.get('month');
  const month =
    rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : currentMonthKey();

  const { start, end } = getMonthBounds(month);

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month },
      include: {
        category: { select: { id: true, name: true, slug: true, color: true, icon: true } },
      },
      orderBy: { category: { name: 'asc' } },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { userId, type: 'EXPENSE', date: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ]);

  const spentMap = new Map(expenses.map((e) => [e.categoryId, Number(e._sum.amount ?? 0)]));

  const enriched = budgets.map((b) => {
    const spent = spentMap.get(b.categoryId) ?? 0;
    const progress = computeBudgetProgress(spent, Number(b.limitAmount));
    return {
      id: b.id,
      month: b.month,
      categoryId: b.categoryId,
      category: b.category,
      ...progress,
    };
  });

  return NextResponse.json({ month, budgets: enriched });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = upsertBudgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { categoryId, month, limitAmount } = parsed.data;
    const budget = await prisma.budget.upsert({
      where: {
        userId_categoryId_month: { userId, categoryId, month },
      },
      update: { limitAmount },
      create: { userId, categoryId, month, limitAmount },
      include: {
        category: { select: { id: true, name: true, slug: true, color: true, icon: true } },
      },
    });

    await syncUserBudgetAlerts(userId, month);

    const { start, end } = getMonthBounds(month);
    const agg = await prisma.transaction.aggregate({
      where: { userId, categoryId, type: 'EXPENSE', date: { gte: start, lt: end } },
      _sum: { amount: true },
    });

    const progress = computeBudgetProgress(Number(agg._sum.amount ?? 0), Number(budget.limitAmount));

    return NextResponse.json(
      {
        budget: {
          id: budget.id,
          month: budget.month,
          categoryId: budget.categoryId,
          category: budget.category,
          ...progress,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error('Upsert budget error:', err);
    return NextResponse.json({ error: 'Unable to save budget' }, { status: 500 });
  }
}
