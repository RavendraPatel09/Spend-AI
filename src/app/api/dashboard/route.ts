import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { computeDashboardAnalytics } from '@/lib/analytics';
import { currentMonthKey, getMonthBounds, getRecentMonthKeys } from '@/lib/format';

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawMonth = searchParams.get('month');
  const selectedMonth =
    rawMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : currentMonthKey();

  const recentKeys = getRecentMonthKeys(selectedMonth, 6);
  const rangeStart = getMonthBounds(recentKeys[0]).start;
  const rangeEnd = getMonthBounds(selectedMonth).end;

  const [transactions, unreadAlertsCount] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: rangeStart, lt: rangeEnd },
      },
      include: {
        category: { select: { id: true, name: true, slug: true, color: true } },
      },
      orderBy: { date: 'desc' },
    }),
    prisma.alert.count({
      where: { userId, isRead: false, isDismissed: false },
    }),
  ]);

  const analytics = computeDashboardAnalytics(
    transactions.map((tx) => ({
      id: tx.id,
      date: tx.date,
      merchant: tx.merchant,
      description: tx.description,
      amount: Number(tx.amount),
      type: tx.type,
      categoryId: tx.category.id,
      categoryName: tx.category.name,
      categorySlug: tx.category.slug,
      categoryColor: tx.category.color,
    })),
    selectedMonth,
    6,
  );

  return NextResponse.json({ ...analytics, unreadAlertsCount });
}
