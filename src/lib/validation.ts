import { z } from 'zod';

export const monthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const transactionTypeSchema = z.enum(['EXPENSE', 'INCOME']);

export const createTransactionSchema = z.object({
  date: z
    .string()
    .min(1, 'Date is required')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date'),
  description: z.string().trim().min(1, 'Description is required').max(200),
  merchant: z.string().trim().max(120).optional(),
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a number' })
    .positive('Amount must be greater than zero')
    .max(1_000_000_000, 'Amount is unrealistically large'),
  type: transactionTypeSchema.default('EXPENSE'),
  categoryId: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const updateTransactionSchema = z
  .object({
    date: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date')
      .optional(),
    description: z.string().trim().min(1).max(200).optional(),
    merchant: z.string().trim().min(1).max(120).optional(),
    amount: z.coerce.number().positive().max(1_000_000_000).optional(),
    type: transactionTypeSchema.optional(),
    categoryId: z.string().trim().min(1).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    createRule: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const upsertBudgetSchema = z.object({
  categoryId: z.string().trim().min(1, 'Category is required'),
  month: monthKeySchema,
  limitAmount: z.coerce
    .number({ invalid_type_error: 'Limit must be a number' })
    .positive('Budget limit must be greater than zero')
    .max(1_000_000_000),
});

export const updateBudgetSchema = z.object({
  limitAmount: z.coerce.number().positive('Budget limit must be greater than zero'),
});

export const updateAlertSchema = z.object({
  isRead: z.boolean().optional(),
  isDismissed: z.boolean().optional(),
});

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Please enter a question')
    .max(1000, 'Question is too long (max 1000 characters)'),
  month: monthKeySchema.optional(),
});
