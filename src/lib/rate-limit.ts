export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  timestamps: number[];
}

const store = new Map<string, Bucket>();

/**
 * Sliding-window in-memory rate limiter for auth & sensitive endpoints.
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
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  store.set(params.key, { timestamps: active });

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - active.length),
    retryAfterSeconds: 0,
  };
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
