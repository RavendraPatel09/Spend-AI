import {
  chatRequestSchema,
  createTransactionSchema,
  registerSchema,
  upsertBudgetSchema,
} from '@/lib/validation';

describe('validation schemas (TC-AUTH-03, TC-TX-02, TC-BUD-03, TC-CHAT-03)', () => {
  it('TC-AUTH-03: rejects invalid email or short password', () => {
    expect(
      registerSchema.safeParse({ name: 'Alex', email: 'not-email', password: 'short' }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'StrongPassword1!',
      }).success,
    ).toBe(true);
  });

  it('TC-TX-02: rejects non-positive amount or missing description', () => {
    expect(
      createTransactionSchema.safeParse({
        date: '2026-12-01',
        description: '',
        amount: -10,
      }).success,
    ).toBe(false);
    expect(
      createTransactionSchema.safeParse({
        date: '2026-12-01',
        description: 'Coffee',
        amount: 0,
      }).success,
    ).toBe(false);
  });

  it('TC-BUD-03: rejects zero or negative budget limit', () => {
    expect(
      upsertBudgetSchema.safeParse({ categoryId: 'cat-1', month: '2026-12', limitAmount: 0 })
        .success,
    ).toBe(false);
    expect(
      upsertBudgetSchema.safeParse({ categoryId: 'cat-1', month: '2026-12', limitAmount: 450 })
        .success,
    ).toBe(true);
  });

  it('TC-CHAT-03: rejects whitespace-only chat message', () => {
    expect(chatRequestSchema.safeParse({ message: '   ' }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: 'How did I spend?' }).success).toBe(true);
  });
});
