import { parseTransactionCsv } from '@/lib/csv-parser';

describe('csv-parser (TC-TX-03, TC-TX-04, TC-TX-05, TC-SEC-03)', () => {
  it('TC-TX-03: parses standard Date,Description,Amount CSV rows', () => {
    const csv = [
      'Date,Description,Amount',
      '2026-12-01,Whole Foods Market,-142.50',
      '2026-12-02,Acme Corp Payroll,5000.00',
      '2026-12-03,Blue Bottle Coffee,6.75',
    ].join('\n');

    const result = parseTransactionCsv(csv);
    expect(result.errors).toHaveLength(0);
    expect(result.transactions).toHaveLength(3);
    expect(result.transactions[0]).toMatchObject({
      merchant: 'Whole Foods Market',
      amount: 142.5,
      type: 'EXPENSE',
    });
    expect(result.transactions[1]).toMatchObject({
      amount: 5000,
      type: 'INCOME',
    });
    expect(result.transactions[2]).toMatchObject({
      amount: 6.75,
      type: 'EXPENSE',
    });
  });

  it('TC-TX-04: parses CSV with split Debit/Credit columns', () => {
    const csv = [
      'Date,Merchant,Debit,Credit',
      '12/05/2026,Uber Trip,24.80,',
      '12/06/2026,Direct Deposit,,2500.00',
    ].join('\n');

    const result = parseTransactionCsv(csv);
    expect(result.errors).toHaveLength(0);
    expect(result.transactions).toHaveLength(2);
    expect(result.transactions[0]).toMatchObject({ type: 'EXPENSE', amount: 24.8 });
    expect(result.transactions[1]).toMatchObject({ type: 'INCOME', amount: 2500 });
  });

  it('TC-TX-05: handles malformed CSV rows gracefully with row numbers', () => {
    const csv = [
      'Date,Description,Amount',
      'not-a-date,Coffee Shop,5.00',
      '2026-12-08,Valid Store,25.00',
      '2026-12-09,Bad Amount,abc',
      '2026-12-10,,10.00',
    ].join('\n');

    const result = parseTransactionCsv(csv);
    expect(result.transactions).toHaveLength(1);
    expect(result.transactions[0].merchant).toBe('Valid Store');
    expect(result.errors).toHaveLength(3);
    expect(result.errors.map((e) => e.rowNumber)).toEqual([2, 4, 5]);
  });

  it('TC-SEC-03: neutralizes spreadsheet formula injection strings', () => {
    const csv = [
      'Date,Description,Amount',
      "2026-12-11,=cmd|'/C calc'!A0,19.99",
    ].join('\n');

    const result = parseTransactionCsv(csv);
    expect(result.transactions).toHaveLength(1);
    expect(result.transactions[0].description.startsWith("'=")).toBe(true);
  });

  it('reports error when required headers are missing', () => {
    const csv = 'ColA,ColB\n1,2';
    const result = parseTransactionCsv(csv);
    expect(result.transactions).toHaveLength(0);
    expect(result.errors[0].reason).toMatch(/must include Date/i);
  });
});
