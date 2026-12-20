import { NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { getUserCategories } from '@/lib/categories';

export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const categories = await getUserCategories(userId);
  return NextResponse.json({ categories });
}
