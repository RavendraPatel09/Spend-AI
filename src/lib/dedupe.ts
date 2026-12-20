import { normalizeMerchant } from './format';

export interface DedupeKeyInput {
  date: Date | string;
  amount: number;
  merchant: string;
}

export function buildTransactionDedupeKey(tx: DedupeKeyInput): string {
  const datePart =
    typeof tx.date === 'string' ? tx.date.slice(0, 10) : tx.date.toISOString().slice(0, 10);
  const amountPart = Number(tx.amount).toFixed(2);
  const merchantPart = normalizeMerchant(tx.merchant);
  return `${datePart}|${amountPart}|${merchantPart}`;
}

/**
 * Filters out transactions that already exist (or appear twice in the same batch)
 * based on (date + amount + normalized merchant).
 */
export function dedupeTransactions<T extends DedupeKeyInput>(
  incoming: T[],
  existing: DedupeKeyInput[],
): { unique: T[]; duplicateCount: number } {
  const seen = new Set(existing.map(buildTransactionDedupeKey));
  const unique: T[] = [];
  let duplicateCount = 0;

  for (const row of incoming) {
    const key = buildTransactionDedupeKey(row);
    if (seen.has(key)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(key);
    unique.push(row);
  }

  return { unique, duplicateCount };
}
