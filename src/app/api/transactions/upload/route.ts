import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { MAX_CSV_BYTES } from '@/lib/constants';
import { parseTransactionCsv } from '@/lib/csv-parser';
import { getUserCategories } from '@/lib/categories';
import { categorizeTransaction } from '@/lib/categorizer';
import { syncUserBudgetAlerts } from '@/lib/budgets';
import { toMonthKey } from '@/lib/format';

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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

    const [categories, userRules] = await Promise.all([
      getUserCategories(userId),
      prisma.categoryRule.findMany({
        where: { userId },
        include: { category: { select: { slug: true } } },
      }),
    ]);

    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    const rules = userRules.map((r) => ({ pattern: r.pattern, categorySlug: r.category.slug }));
    const availableSlugs = categories.map((c) => c.slug);

    const recordsToCreate = await Promise.all(
      parsedRows.map(async (row) => {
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

    return NextResponse.json(
      {
        importedCount: recordsToCreate.length,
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
