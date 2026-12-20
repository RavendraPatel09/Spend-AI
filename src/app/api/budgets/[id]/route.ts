import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { updateBudgetSchema } from '@/lib/validation';
import { syncUserBudgetAlerts } from '@/lib/budgets';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: 'Budget not found' }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateBudgetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const updated = await prisma.budget.update({
    where: { id: existing.id },
    data: { limitAmount: parsed.data.limitAmount },
  });

  await syncUserBudgetAlerts(userId, existing.month);

  return NextResponse.json({
    budget: { ...updated, limitAmount: Number(updated.limitAmount) },
  });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.budget.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: 'Budget not found' }, { status: 404 });
  }

  await prisma.budget.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true, id: existing.id });
}
