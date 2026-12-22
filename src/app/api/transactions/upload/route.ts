import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { MAX_CSV_BYTES } from '@/lib/constants';
import { parseTransactionCsv } from '@/lib/csv-parser';
import { dedupeTransactions } from '@/lib/dedupe';
import { getUserCategories } from '@/lib/categories';
import { categorizeTransaction } from '@/lib/categorizer';
import { syncUserBudgetAlerts } from '@/lib/budgets';
import { toMonthKey } from '@/lib/format';
import { logger, logEvent } from '@/lib/logger';
import { checkRateLimit, RATE_LIMITS, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rate = checkRateLimit({
    key: `upload:${userId}`,
    limit: RATE_LIMITS.upload.limit,
    windowMs: RATE_LIMITS.upload.windowMs,
  });
  if (!rate.allowed) {
    logger.warn('csv_upload_rate_limited', {
      userId,
      meta: { retryAfterSeconds: rate.retryAfterSeconds },
    });
    return rateLimitResponse(rate, 'Too many CSV uploads. Please wait before uploading again.');
  }

  try {
    const contentType = req.headers.get('content-type') ?? '';
    let csvText = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: 'CSV file is required' }, { status: 400 });
      }
      if (file.size > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: 'CSV file exceeds the 5 MB limit' },
          { status: 413 },
        );
      }
      csvText = await file.text();
    } else {
      const raw = await req.json();
      csvText = typeof raw?.csv === 'string' ? raw.csv : '';
      if (Buffer.byteLength(csvText, 'utf8') > MAX_CSV_BYTES) {
        return NextResponse.json(
          { error: 'CSV payload exceeds the 5 MB limit' },
          { status: 413 },
        );
      }
    }

    if (!csvText.trim()) {
      return NextResponse.json({ error: 'CSV content is empty' }, { status: 400 });
    }

    const { transactions: parsedRows, errors } = parseTransactionCsv(csvText);
    if (parsedRows.length === 0) {
      return NextResponse.json(
        { error: 'No valid transactions found in CSV', errors },
        { status: 400 },
      );
    }

    const [categories, userRules, existingTransactions] = await Promise.all([
      getUserCategories(userId),
      prisma.categoryRule.findMany({
        where: { userId },
        include: { category: { select: { slug: true } } },
      }),
      prisma.transaction.findMany({
        where: { userId },
        select: { date: true, amount: true, merchant: true },
      }),
    ]);

    const { unique: uniqueRows, duplicateCount } = dedupeTransactions(
      parsedRows,
      existingTransactions.map((t) => ({
        date: t.date,
        amount: Number(t.amount),
        merchant: t.merchant,
      })),
    );

    if (uniqueRows.length === 0) {
      logEvent({
        level: 'info',
        event: 'csv_upload_all_duplicates',
        userId,
        meta: { duplicateCount, skippedCount: errors.length },
      });
      return NextResponse.json(
        {
          importedCount: 0,
          duplicateCount,
          skippedCount: errors.length,
          errors,
        },
        { status: 200 },
      );
    }

    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    const rules = userRules.map((r) => ({ pattern: r.pattern, categorySlug: r.category.slug }));
    const availableSlugs = categories.map((c) => c.slug);

    const recordsToCreate = await Promise.all(
      uniqueRows.map(async (row) => {
        const result = await categorizeTransaction({
          description: row.description,
          merchant: row.merchant,
          type: row.type,
          categoryHint: row.categoryHint,
          rules,
          availableSlugs,
        });
        const category = catBySlug.get(result.categorySlug) ?? catBySlug.get('other') ?? categories[0];
        return {
          userId,
          categoryId: category.id,
          date: row.date,
          description: row.description,
          merchant: row.merchant,
          amount: row.amount,
          type: row.type,
          source: 'CSV' as const,
          aiCategorized: result.aiCategorized,
        };
      }),
    );

    await prisma.transaction.createMany({ data: recordsToCreate });

    // Sync budget alerts for every affected month
    const affectedMonths = new Set(recordsToCreate.map((r) => toMonthKey(r.date)));
    for (const month of affectedMonths) {
      await syncUserBudgetAlerts(userId, month);
    }

    logEvent({
      level: 'info',
      event: 'csv_upload_completed',
      userId,
      meta: {
        importedCount: recordsToCreate.length,
        duplicateCount,
        skippedCount: errors.length,
      },
    });

    return NextResponse.json(
      {
        importedCount: recordsToCreate.length,
        duplicateCount,
        skippedCount: errors.length,
        errors,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error('CSV upload error:', err);
    return NextResponse.json({ error: 'Failed to process CSV upload' }, { status: 500 });
  }
}
