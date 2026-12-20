export interface DefaultCategoryDef {
  name: string;
  slug: string;
  color: string;
  icon: string;
}

export const DEFAULT_CATEGORIES: DefaultCategoryDef[] = [
  { name: 'Groceries', slug: 'groceries', color: '#10b981', icon: 'shopping-cart' },
  { name: 'Dining', slug: 'dining', color: '#f97316', icon: 'utensils' },
  { name: 'Transport', slug: 'transport', color: '#3b82f6', icon: 'car' },
  { name: 'Housing', slug: 'housing', color: '#6366f1', icon: 'home' },
  { name: 'Utilities', slug: 'utilities', color: '#06b6d4', icon: 'zap' },
  { name: 'Shopping', slug: 'shopping', color: '#ec4899', icon: 'shopping-bag' },
  { name: 'Entertainment', slug: 'entertainment', color: '#a855f7', icon: 'film' },
  { name: 'Subscriptions', slug: 'subscriptions', color: '#8b5cf6', icon: 'repeat' },
  { name: 'Health', slug: 'health', color: '#ef4444', icon: 'heart-pulse' },
  { name: 'Travel', slug: 'travel', color: '#14b8a6', icon: 'plane' },
  { name: 'Income', slug: 'income', color: '#22c55e', icon: 'wallet' },
  { name: 'Other', slug: 'other', color: '#64748b', icon: 'tag' },
];

export const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALERT_THRESHOLDS = [80, 100] as const;
