import { NextResponse } from 'next/server';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitPreset {
  limit: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  authRegister: { limit: 5, windowMs: 15 * 60 * 1000 },
  authLogin: { limit: 10, windowMs: 15 * 60 * 1000 },
  upload: { limit: 10, windowMs: 10 * 60 * 1000 },
  categorize: { limit: 10, windowMs: 10 * 60 * 1000 },
  chat: { limit: 20, windowMs: 60 * 1000 },
  api: { limit: 60, windowMs: 60 * 1000 },
} satisfies Record<string, RateLimitPreset>;

interface Bucket {
  timestamps: number[];
}

const store = new Map<string, Bucket>();

/**
 * Sliding-window in-memory rate limiter for auth, AI, upload, and API routes.
 * For multi-instance horizontal scaling, swap this backing store for Redis/Upstash.
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
}): RateLimitResult {
  const now = params.now ?? Date.now();
  const windowStart = now - params.windowMs;

  const existing = store.get(params.key) ?? { timestamps: [] };
  const active = existing.timestamps.filter((ts) => ts > windowStart);

  if (active.length >= params.limit) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + params.windowMs - now) / 1000));
    store.set(params.key, { timestamps: active });
    return {
      allowed: false,
      limit: params.limit,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  store.set(params.key, { timestamps: active });

  return {
    allowed: true,
    limit: params.limit,
    remaining: Math.max(0, params.limit - active.length),
    retryAfterSeconds: 0,
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
  };
  if (!result.allowed) {
    headers['Retry-After'] = String(result.retryAfterSeconds);
  }
  return headers;
}

export function rateLimitResponse(
  result: RateLimitResult,
  message = 'Too many requests. Please try again later.',
) {
  return NextResponse.json(
    {
      error: {
        code: 'RATE_LIMITED',
        message,
      },
    },
    { status: 429, headers: rateLimitHeaders(result) },
  );
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip')?.trim() ?? 'unknown';
}

export function resetRateLimitStore(): void {
  store.clear();
}
