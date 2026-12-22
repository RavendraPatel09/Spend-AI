import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { chatRequestSchema } from '@/lib/validation';
import { currentMonthKey, getMonthBounds, getRecentMonthKeys } from '@/lib/format';
import { answerFinancialQuestion, buildFinancialContext } from '@/lib/chat-rag';
import { checkRateLimit, RATE_LIMITS, rateLimitResponse } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const messages = await prisma.chatMessage.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rate = checkRateLimit({
    key: `chat:${userId}`,
    limit: RATE_LIMITS.chat.limit,
    windowMs: RATE_LIMITS.chat.windowMs,
  });
  if (!rate.allowed) {
    logger.warn('chat_rate_limited', {
      userId,
      meta: { retryAfterSeconds: rate.retryAfterSeconds },
    });
    return rateLimitResponse(rate, 'Too many chat questions. Please wait a moment and try again.');
  }

  try {
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const selectedMonth = parsed.data.month ?? currentMonthKey();
    const recentKeys = getRecentMonthKeys(selectedMonth, 6);
    const rangeStart = getMonthBounds(recentKeys[0]).start;
    const rangeEnd = getMonthBounds(selectedMonth).end;

    const [transactions, budgets, alerts] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId, date: { gte: rangeStart, lt: rangeEnd } },
        include: {
          category: { select: { id: true, name: true, slug: true, color: true } },
        },
        orderBy: { date: 'desc' },
      }),
      prisma.budget.findMany({
        where: { userId, month: selectedMonth },
        include: { category: { select: { id: true, name: true } } },
      }),
      prisma.alert.findMany({
        where: { userId, isDismissed: false, month: selectedMonth },
        orderBy: { threshold: 'desc' },
        take: 5,
      }),
    ]);

    const context = buildFinancialContext({
      transactions: transactions.map((tx) => ({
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
      budgets: budgets.map((b) => ({
        categoryId: b.categoryId,
        categoryName: b.category.name,
        limitAmount: Number(b.limitAmount),
      })),
      alerts: alerts.map((a) => ({
        message: a.message,
        threshold: a.threshold,
        month: a.month,
      })),
      selectedMonth,
      query: parsed.data.message,
    });

    const userMsg = await prisma.chatMessage.create({
      data: {
        userId,
        role: 'USER',
        content: parsed.data.message,
      },
    });

    const { answer, provider } = await answerFinancialQuestion(parsed.data.message, context);

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        userId,
        role: 'ASSISTANT',
        content: answer,
      },
    });

    logger.info('chat_query_answered', {
      userId,
      meta: { provider, month: selectedMonth, questionLength: parsed.data.message.length },
    });

    return NextResponse.json({
      userMessage: { ...userMsg, createdAt: userMsg.createdAt.toISOString() },
      assistantMessage: { ...assistantMsg, createdAt: assistantMsg.createdAt.toISOString() },
      provider,
    });
  } catch (err) {
    logger.error('chat_query_error', {
      userId,
      meta: { message: err instanceof Error ? err.message : 'unknown' },
    });
    return NextResponse.json({ error: 'Unable to answer question' }, { status: 500 });
  }
}

export async function DELETE() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await prisma.chatMessage.deleteMany({ where: { userId } });
  return NextResponse.json({ cleared: true });
}
