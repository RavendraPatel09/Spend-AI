import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { registerSchema } from '@/lib/validation';
import { ensureDefaultCategories } from '@/lib/categories';
import { checkRateLimit, getClientIp, RATE_LIMITS, rateLimitResponse } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit({
      key: `register:${ip}`,
      limit: RATE_LIMITS.authRegister.limit,
      windowMs: RATE_LIMITS.authRegister.windowMs,
    });
    if (!rate.allowed) {
      logger.warn('auth_register_rate_limited', {
        meta: { ip, retryAfterSeconds: rate.retryAfterSeconds },
      });
      return rateLimitResponse(rate, 'Too many signup attempts. Please try again later.');
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      logger.warn('auth_register_conflict', { meta: { reason: 'duplicate_email' } });
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await ensureDefaultCategories();

    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    logger.info('auth_register_success', { userId: user.id });
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    logger.error('auth_register_error', {
      meta: { message: err instanceof Error ? err.message : 'unknown' },
    });
    return NextResponse.json({ error: 'Unable to create account' }, { status: 500 });
  }
}
