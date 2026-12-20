import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const alerts = await prisma.alert.findMany({
    where: { userId, isDismissed: false },
    include: {
      category: { select: { id: true, name: true, slug: true, color: true } },
    },
    orderBy: [{ isRead: 'asc' }, { threshold: 'desc' }, { createdAt: 'desc' }],
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return NextResponse.json({
    alerts: alerts.map((a) => ({
      ...a,
      spentAmount: Number(a.spentAmount),
      limitAmount: Number(a.limitAmount),
      createdAt: a.createdAt.toISOString(),
    })),
    unreadCount,
  });
}
