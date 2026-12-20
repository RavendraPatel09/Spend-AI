import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { updateAlertSchema } from '@/lib/validation';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.alert.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: 'Alert not found' }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const updated = await prisma.alert.update({
    where: { id: existing.id },
    data: {
      ...(parsed.data.isRead !== undefined ? { isRead: parsed.data.isRead } : {}),
      ...(parsed.data.isDismissed !== undefined ? { isDismissed: parsed.data.isDismissed } : {}),
    },
  });

  return NextResponse.json({
    alert: {
      ...updated,
      spentAmount: Number(updated.spentAmount),
      limitAmount: Number(updated.limitAmount),
    },
  });
}
