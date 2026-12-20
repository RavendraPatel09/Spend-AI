import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  const uptimeSeconds = Math.round(process.uptime());

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { status: 'degraded', database: 'unconfigured', uptimeSeconds, timestamp },
      { status: 503 },
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: 'ok',
      database: 'connected',
      uptimeSeconds,
      timestamp,
    });
  } catch {
    return NextResponse.json(
      { status: 'error', database: 'unreachable', uptimeSeconds, timestamp },
      { status: 503 },
    );
  }
}
