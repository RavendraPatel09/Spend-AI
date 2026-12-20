/**
 * @jest-environment node
 */
jest.mock('@/lib/auth', () => ({
  requireUserId: jest.fn(),
}));

jest.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: jest.fn(), create: jest.fn() },
    transaction: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      groupBy: jest.fn(),
      aggregate: jest.fn(),
    },
    category: { findMany: jest.fn(), createMany: jest.fn() },
    categoryRule: { findMany: jest.fn(), upsert: jest.fn() },
    budget: { findMany: jest.fn(), findFirst: jest.fn(), upsert: jest.fn(), delete: jest.fn() },
    alert: { findMany: jest.fn(), findFirst: jest.fn(), count: jest.fn(), update: jest.fn(), upsert: jest.fn() },
    chatMessage: { findMany: jest.fn(), create: jest.fn(), deleteMany: jest.fn() },
  },
}));

import { requireUserId } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { POST as registerPost } from '@/app/api/auth/register/route';
import { GET as transactionsGet } from '@/app/api/transactions/route';
import { DELETE as transactionDelete, PATCH as transactionPatch } from '@/app/api/transactions/[id]/route';
import { GET as dashboardGet } from '@/app/api/dashboard/route';
import { GET as budgetsGet } from '@/app/api/budgets/route';
import { DELETE as budgetDelete } from '@/app/api/budgets/[id]/route';
import { GET as alertsGet } from '@/app/api/alerts/route';
import { PATCH as alertPatch } from '@/app/api/alerts/[id]/route';
import { GET as chatGet } from '@/app/api/chat/route';

const mockRequireUserId = requireUserId as jest.MockedFunction<typeof requireUserId>;
const mockPrisma = prisma as unknown as Record<string, Record<string, jest.Mock>>;

describe('API integration & security isolation (TC-AUTH-01/02, TC-SEC-01/02, TC-TX-07)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('TC-SEC-01: blocks unauthenticated access across all protected routes', async () => {
    mockRequireUserId.mockResolvedValue(null);

    const txRes = await transactionsGet(new Request('http://localhost/api/transactions'));
    const dashRes = await dashboardGet(new Request('http://localhost/api/dashboard'));
    const budRes = await budgetsGet(new Request('http://localhost/api/budgets'));
    const alertRes = await alertsGet();
    const chatRes = await chatGet();

    expect(txRes.status).toBe(401);
    expect(dashRes.status).toBe(401);
    expect(budRes.status).toBe(401);
    expect(alertRes.status).toBe(401);
    expect(chatRes.status).toBe(401);
  });

  it('TC-AUTH-01: registers new user and returns 201 without passwordHash', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.category.findMany.mockResolvedValue([
      { slug: 'groceries' },
    ]);
    mockPrisma.user.create.mockResolvedValue({
      id: 'user-1',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      createdAt: new Date(),
    });

    const req = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Rivera',
        email: 'alex@example.com',
        password: 'StrongPassword123!',
      }),
    });

    const res = await registerPost(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.user.email).toBe('alex@example.com');
    expect(data.user.passwordHash).toBeUndefined();
  });

  it('TC-AUTH-02: rejects duplicate email registration with 409', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'existing' });

    const req = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alex Rivera',
        email: 'dup@example.com',
        password: 'StrongPassword123!',
      }),
    });

    const res = await registerPost(req);
    expect(res.status).toBe(409);
  });

  it('TC-SEC-02: enforces cross-user data isolation on PATCH/DELETE', async () => {
    mockRequireUserId.mockResolvedValue('user-b');
    mockPrisma.transaction.findFirst.mockResolvedValue(null);
    mockPrisma.budget.findFirst.mockResolvedValue(null);
    mockPrisma.alert.findFirst.mockResolvedValue(null);

    const txDel = await transactionDelete(
      new Request('http://localhost/api/transactions/tx-a', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'tx-a' }) },
    );
    const txPatch = await transactionPatch(
      new Request('http://localhost/api/transactions/tx-a', {
        method: 'PATCH',
        body: JSON.stringify({ description: 'Hacked' }),
      }),
      { params: Promise.resolve({ id: 'tx-a' }) },
    );
    const budDel = await budgetDelete(
      new Request('http://localhost/api/budgets/bud-a', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'bud-a' }) },
    );
    const alertP = await alertPatch(
      new Request('http://localhost/api/alerts/alert-a', {
        method: 'PATCH',
        body: JSON.stringify({ isRead: true }),
      }),
      { params: Promise.resolve({ id: 'alert-a' }) },
    );

    expect(txDel.status).toBe(404);
    expect(txPatch.status).toBe(404);
    expect(budDel.status).toBe(404);
    expect(alertP.status).toBe(404);
    expect(mockPrisma.transaction.delete).not.toHaveBeenCalled();
    expect(mockPrisma.budget.delete).not.toHaveBeenCalled();
  });

  it('TC-TX-07: allows owner to delete own transaction', async () => {
    mockRequireUserId.mockResolvedValue('user-a');
    mockPrisma.transaction.findFirst.mockResolvedValue({ id: 'tx-a', userId: 'user-a' });
    mockPrisma.transaction.delete.mockResolvedValue({ id: 'tx-a' });

    const res = await transactionDelete(
      new Request('http://localhost/api/transactions/tx-a', { method: 'DELETE' }),
      { params: Promise.resolve({ id: 'tx-a' }) },
    );

    expect(res.status).toBe(200);
    expect(mockPrisma.transaction.delete).toHaveBeenCalledWith({ where: { id: 'tx-a' } });
  });
});
