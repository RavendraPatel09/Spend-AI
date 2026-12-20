import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DEFAULT_CATEGORIES } from '../src/lib/constants';
import { toMonthKey } from '../src/lib/format';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding default categories...');
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { slug: cat.slug, userId: null },
    });
    if (!existing) {
      await prisma.category.create({
        data: {
          name: cat.name,
          slug: cat.slug,
          color: cat.color,
          icon: cat.icon,
          isDefault: true,
          userId: null,
        },
      });
    }
  }

  const demoEmail = 'demo@spendwise.ai';
  let user = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!user) {
    const passwordHash = await bcrypt.hash('DemoPass123!', 12);
    user = await prisma.user.create({
      data: {
        name: 'Demo User',
        email: demoEmail,
        passwordHash,
      },
    });
    console.log('Created demo user: demo@spendwise.ai / DemoPass123!');
  }

  const categories = await prisma.category.findMany({ where: { userId: null } });
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const existingTxCount = await prisma.transaction.count({ where: { userId: user.id } });
  if (existingTxCount === 0) {
    const now = new Date();
    const monthOffset = (offset: number, day: number) =>
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, day));

    const samples: Array<{
      offset: number;
      day: number;
      merchant: string;
      description: string;
      amount: number;
      type: 'EXPENSE' | 'INCOME';
      slug: string;
    }> = [
      { offset: 0, day: 1, merchant: 'Acme Corp Payroll', description: 'Monthly Salary Direct Deposit', amount: 5400, type: 'INCOME', slug: 'income' },
      { offset: 0, day: 2, merchant: 'Greenwood Apartments', description: 'Monthly Apartment Rent', amount: 1850, type: 'EXPENSE', slug: 'housing' },
      { offset: 0, day: 3, merchant: 'Whole Foods Market', description: 'Weekly Groceries', amount: 142.85, type: 'EXPENSE', slug: 'groceries' },
      { offset: 0, day: 4, merchant: 'Blue Bottle Coffee', description: 'Latte and Pastry', amount: 14.5, type: 'EXPENSE', slug: 'dining' },
      { offset: 0, day: 5, merchant: 'Uber', description: 'Ride to Downtown Office', amount: 26.4, type: 'EXPENSE', slug: 'transport' },
      { offset: 0, day: 7, merchant: 'Trader Joes', description: 'Groceries & Produce', amount: 98.2, type: 'EXPENSE', slug: 'groceries' },
      { offset: 0, day: 8, merchant: 'Netflix', description: 'Monthly Subscription', amount: 15.99, type: 'EXPENSE', slug: 'subscriptions' },
      { offset: 0, day: 9, merchant: 'Chipotle', description: 'Burrito Bowl Lunch', amount: 18.75, type: 'EXPENSE', slug: 'dining' },
      { offset: 0, day: 11, merchant: 'PG&E Electric', description: 'Monthly Electric Bill', amount: 112.3, type: 'EXPENSE', slug: 'utilities' },
      { offset: 0, day: 12, merchant: 'Amazon', description: 'Home Office Desk Lamp', amount: 74.99, type: 'EXPENSE', slug: 'shopping' },
      { offset: 0, day: 14, merchant: 'Sweetgreen', description: 'Salad Dinner', amount: 22.1, type: 'EXPENSE', slug: 'dining' },
      { offset: 0, day: 15, merchant: 'Whole Foods Market', description: 'Weekly Groceries', amount: 176.4, type: 'EXPENSE', slug: 'groceries' },
      { offset: 0, day: 16, merchant: 'Spotify', description: 'Spotify Premium', amount: 11.99, type: 'EXPENSE', slug: 'subscriptions' },
      { offset: 0, day: 18, merchant: 'DoorDash', description: 'Thai Dinner Delivery', amount: 54.8, type: 'EXPENSE', slug: 'dining' },
      { offset: 1, day: 1, merchant: 'Acme Corp Payroll', description: 'Monthly Salary Direct Deposit', amount: 5400, type: 'INCOME', slug: 'income' },
      { offset: 1, day: 2, merchant: 'Greenwood Apartments', description: 'Monthly Apartment Rent', amount: 1850, type: 'EXPENSE', slug: 'housing' },
      { offset: 1, day: 6, merchant: 'Trader Joes', description: 'Weekly Groceries', amount: 210.5, type: 'EXPENSE', slug: 'groceries' },
      { offset: 1, day: 10, merchant: 'Delta Air Lines', description: 'Weekend Flight', amount: 342, type: 'EXPENSE', slug: 'travel' },
      { offset: 1, day: 14, merchant: 'Chipotle', description: 'Lunch', amount: 38.4, type: 'EXPENSE', slug: 'dining' },
      { offset: 2, day: 1, merchant: 'Acme Corp Payroll', description: 'Monthly Salary Direct Deposit', amount: 5200, type: 'INCOME', slug: 'income' },
      { offset: 2, day: 2, merchant: 'Greenwood Apartments', description: 'Monthly Apartment Rent', amount: 1850, type: 'EXPENSE', slug: 'housing' },
      { offset: 2, day: 9, merchant: 'Whole Foods Market', description: 'Groceries', amount: 388.9, type: 'EXPENSE', slug: 'groceries' },
      { offset: 2, day: 17, merchant: 'Target', description: 'Household Essentials', amount: 129.45, type: 'EXPENSE', slug: 'shopping' },
    ];

    for (const s of samples) {
      const cat = catBySlug.get(s.slug) ?? catBySlug.get('other');
      if (!cat) continue;
      await prisma.transaction.create({
        data: {
          userId: user.id,
          categoryId: cat.id,
          date: monthOffset(s.offset, s.day),
          merchant: s.merchant,
          description: s.description,
          amount: s.amount,
          type: s.type,
          source: 'MANUAL',
          aiCategorized: true,
        },
      });
    }

    const thisMonth = toMonthKey(now);
    const budgetDefs = [
      { slug: 'groceries', limit: 480 },
      { slug: 'dining', limit: 130 },
      { slug: 'shopping', limit: 250 },
      { slug: 'utilities', limit: 150 },
    ];

    for (const b of budgetDefs) {
      const cat = catBySlug.get(b.slug);
      if (!cat) continue;
      await prisma.budget.upsert({
        where: {
          userId_categoryId_month: {
            userId: user.id,
            categoryId: cat.id,
            month: thisMonth,
          },
        },
        update: { limitAmount: b.limit },
        create: {
          userId: user.id,
          categoryId: cat.id,
          month: thisMonth,
          limitAmount: b.limit,
        },
      });
    }
    console.log(`Seeded ${samples.length} sample transactions and ${budgetDefs.length} budgets.`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
