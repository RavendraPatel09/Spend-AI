import Papa from 'papaparse';
import { sanitizeCsvText } from './format';

export interface ParsedTransactionRow {
  rowNumber: number;
  date: Date;
  description: string;
  merchant: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  categoryHint?: string;
}

export interface CsvParseError {
  rowNumber: number;
  reason: string;
}

export interface CsvParseResult {
  transactions: ParsedTransactionRow[];
  errors: CsvParseError[];
}

function parseNumericAmount(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[$,\s]/g, '').replace(/^\((.+)\)$/, '-$1');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateValue(raw: unknown): Date | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support YYYY-MM-DD cleanly in UTC
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const d = new Date(Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Support MM/DD/YYYY
  const usMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(trimmed);
  if (usMatch) {
    const year = usMatch[3].length === 2 ? 2000 + Number(usMatch[3]) : Number(usMatch[3]);
    const month = Number(usMatch[1]) - 1;
    const day = Number(usMatch[2]);
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const d = new Date(Date.UTC(year, month, day));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed);
}

function findHeader(headers: string[], candidates: string[]): string | undefined {
  const lowered = new Map(headers.map((h) => [h.trim().toLowerCase(), h]));
  for (const candidate of candidates) {
    const exact = lowered.get(candidate);
    if (exact) return exact;
  }
  for (const candidate of candidates) {
    for (const [key, original] of lowered.entries()) {
      if (key.includes(candidate)) return original;
    }
  }
  return undefined;
}

export function extractMerchantFromDescription(description: string): string {
  const cleaned = description
    .replace(/^(pos|debit|credit|ach|sq \*|tst\*|paypal \*|stripe \*)\s+/i, '')
    .replace(/\s+#\d+.*$/, '')
    .replace(/\s+\d{3,}.*$/, '')
    .trim();
  return sanitizeCsvText(cleaned || description).slice(0, 120);
}

export function parseTransactionCsv(csvContent: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(csvContent, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  const headers = parsed.meta.fields ?? [];
  const dateHeader = findHeader(headers, ['date', 'transaction date', 'posted date']);
  const descHeader = findHeader(headers, ['description', 'merchant', 'name', 'payee', 'memo']);
  const amountHeader = findHeader(headers, ['amount', 'value', 'total']);
  const debitHeader = findHeader(headers, ['debit', 'withdrawal', 'outflow']);
  const creditHeader = findHeader(headers, ['credit', 'deposit', 'inflow']);
  const categoryHeader = findHeader(headers, ['category', 'type']);
  const directionHeader = findHeader(headers, ['transaction type', 'dr/cr', 'flow']);

  const transactions: ParsedTransactionRow[] = [];
  const errors: CsvParseError[] = [];

  if (!dateHeader || !descHeader || (!amountHeader && !debitHeader && !creditHeader)) {
    return {
      transactions: [],
      errors: [
        {
          rowNumber: 1,
          reason:
            'CSV must include Date, Description (or Merchant), and Amount (or Debit/Credit) columns.',
        },
      ],
    };
  }

  parsed.data.forEach((row, index) => {
    const rowNumber = index + 2; // 1-based including header row
    const date = parseDateValue(row[dateHeader]);
    if (!date) {
      errors.push({ rowNumber, reason: `Invalid or missing date: "${row[dateHeader] ?? ''}"` });
      return;
    }

    const rawDesc = (row[descHeader] ?? '').trim();
    if (!rawDesc) {
      errors.push({ rowNumber, reason: 'Missing description/merchant' });
      return;
    }
    const description = sanitizeCsvText(rawDesc).slice(0, 200);
    const merchant = extractMerchantFromDescription(rawDesc);

    let amount: number | null = null;
    let type: 'EXPENSE' | 'INCOME' = 'EXPENSE';

    if (debitHeader || creditHeader) {
      const debit = debitHeader ? parseNumericAmount(row[debitHeader]) : null;
      const credit = creditHeader ? parseNumericAmount(row[creditHeader]) : null;

      if (credit !== null && credit > 0 && (debit === null || debit === 0)) {
        amount = Math.abs(credit);
        type = 'INCOME';
      } else if (debit !== null && debit !== 0) {
        amount = Math.abs(debit);
        type = 'EXPENSE';
      } else if (amountHeader) {
        const val = parseNumericAmount(row[amountHeader]);
        if (val !== null && val !== 0) {
          amount = Math.abs(val);
          type = val > 0 ? 'INCOME' : 'EXPENSE';
        }
      }
    } else if (amountHeader) {
      const val = parseNumericAmount(row[amountHeader]);
      if (val !== null && val !== 0) {
        amount = Math.abs(val);
        const dir = directionHeader ? String(row[directionHeader] ?? '').toLowerCase() : '';
        if (dir.includes('credit') || dir.includes('income') || dir === 'cr') {
          type = 'INCOME';
        } else if (dir.includes('debit') || dir.includes('expense') || dir === 'dr') {
          type = 'EXPENSE';
        } else if (val < 0) {
          type = 'EXPENSE';
        } else {
          const looksLikeIncome =
            /payroll|salary|direct deposit|refund|dividend|interest|reimbursement/i.test(rawDesc);
          type = looksLikeIncome ? 'INCOME' : 'EXPENSE';
        }
      }
    }

    if (amount === null || amount <= 0) {
      errors.push({ rowNumber, reason: 'Invalid or zero transaction amount' });
      return;
    }

    const categoryHint = categoryHeader ? String(row[categoryHeader] ?? '').trim() : undefined;

    transactions.push({
      rowNumber,
      date,
      description,
      merchant,
      amount: Math.round(amount * 100) / 100,
      type,
      categoryHint: categoryHint ? sanitizeCsvText(categoryHint) : undefined,
    });
  });

  return { transactions, errors };
}
