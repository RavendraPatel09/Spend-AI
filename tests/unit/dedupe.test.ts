import { buildTransactionDedupeKey, dedupeTransactions } from '@/lib/dedupe';

describe('dedupe (TC-TX-08)', () => {
  it('builds consistent key from date, amount, and normalized merchant', () => {
    const k1 = buildTransactionDedupeKey({
      date: new Date('2026-12-01T14:20:00Z'),
      amount: 14.5,
      merchant: 'Blue Bottle Coffee #12',
    });
    const k2 = buildTransactionDedupeKey({
      date: '2026-12-01',
      amount: 14.5,
      merchant: 'blue bottle coffee 44',
    });
    expect(k1).toBe(k2);
  });

  it('skips rows matching existing DB records or duplicates within the same CSV batch', () => {
    const existing = [{ date: '2026-12-01', amount: 142.85, merchant: 'Whole Foods Market' }];
    const incoming = [
      { date: '2026-12-01', amount: 142.85, merchant: 'Whole Foods Market #3' },
      { date: '2026-12-02', amount: 18.75, merchant: 'Chipotle' },
      { date: '2026-12-02', amount: 18.75, merchant: 'Chipotle' },
    ];

    const result = dedupeTransactions(incoming, existing);
    expect(result.unique).toHaveLength(1);
    expect(result.unique[0].merchant).toBe('Chipotle');
    expect(result.duplicateCount).toBe(2);
  });
});
