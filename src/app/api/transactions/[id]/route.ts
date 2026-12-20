import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { updateTransactionSchema } from '@/lib/validation';
import { extractMerchantPattern } from '@/lib/categorizer';
import { syncUserBudgetAlerts } from '@/lib/budgets';
import { toMonthKey } from '@/lib/format';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = updateTransactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { createRule = true, ...fields } = parsed.data;
    const categoryChanged = Boolean(fields.categoryId && fields.categoryId !== existing.categoryId);

    const updated = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        ...(fields.date ? { date: new Date(fields.date) } : {}),
        ...(fields.description !== undefined ? { description: fields.description } : {}),
        ...(fields.merchant !== undefined ? { merchant: fields.merchant } : {}),
        ...(fields.amount !== undefined ? { amount: fields.amount } : {}),
        ...(fields.type !== undefined ? { type: fields.type } : {}),
        ...(fields.categoryId !== undefined ? { categoryId: fields.categoryId } : {}),
        ...(fields.notes !== undefined ? { notes: fields.notes } : {}),
        ...(categoryChanged ? { aiCategorized: false } : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true, color: true, icon: true } },
      },
    });

    // Feedback loop: save a user rule whenever they manually correct a category
    let ruleSaved = false;
    if (categoryChanged && createRule && fields.categoryId) {
      const pattern = extractMerchantPattern(updated.merchant || updated.description);
      if (pattern.length >= 2) {
        await prisma.categoryRule.upsert({
          where: { userId_pattern: { userId, pattern } },
          update: { categoryId: fields.categoryId },
          create: { userId, categoryId: fields.categoryId, pattern },
        });
        ruleSaved = true;
      }
    }

    await syncUserBudgetAlerts(userId, toMonthKey(updated.date));

    return NextResponse.json({
      transaction: {
        ...updated,
        amount: Number(updated.amount),
        date: updated.date.toISOString(),
      },
      ruleSaved,
    });
  } catch (err) {
    console.error('Update transaction error:', err);
    return NextResponse.json({ error: 'Unable to update transaction' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  await prisma.transaction.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true, id: existing.id });
}
