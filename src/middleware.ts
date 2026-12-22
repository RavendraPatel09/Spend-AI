import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitHeaders } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>(['http://localhost:3000', 'http://localhost:3001']);
  if (process.env.NEXTAUTH_URL) {
    try {
      origins.add(new URL(process.env.NEXTAUTH_URL).origin);
    } catch {
      // Ignore malformed env URL
    }
  }
  if (process.env.ALLOWED_ORIGIN) {
    for (const item of process.env.ALLOWED_ORIGIN.split(',')) {
      const trimmed = item.trim();
      if (trimmed) origins.add(trimmed);
    }
  }
  return origins;
}

export function middleware(req: NextRequest) {
  const requestId = req.headers.get('x-request-id') ?? crypto.randomUUID();
  const origin = req.headers.get('origin');
  const allowedOrigins = getAllowedOrigins();
  const isAllowedOrigin = Boolean(origin && allowedOrigins.has(origin));
  const path = req.nextUrl.pathname;

  // Handle CORS preflight requests for API routes
  if (req.method === 'OPTIONS') {
    const preflight = new NextResponse(null, { status: isAllowedOrigin ? 204 : 403 });
    preflight.headers.set('x-request-id', requestId);
    if (isAllowedOrigin && origin) {
      preflight.headers.set('Access-Control-Allow-Origin', origin);
      preflight.headers.set('Access-Control-Allow-Credentials', 'true');
      preflight.headers.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      preflight.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      preflight.headers.set('Vary', 'Origin');
    }
    return preflight;
  }

  // Global per-IP rate limiting for API routes (exclude health checks for uptime monitors)
  let rlHeaders: Record<string, string> = {};
  if (path !== '/api/health') {
    const ip = getClientIp(req);
    const rate = checkRateLimit({
      key: `api:${ip}`,
      limit: 60,
      windowMs: 60 * 1000,
    });
    rlHeaders = rateLimitHeaders(rate);

    if (!rate.allowed) {
      logger.warn('api_rate_limited', {
        requestId,
        meta: { method: req.method, path, ip, retryAfterSeconds: rate.retryAfterSeconds },
      });
      const blocked = NextResponse.json(
        { error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down.' } },
        { status: 429 },
      );
      blocked.headers.set('x-request-id', requestId);
      for (const [k, v] of Object.entries(rlHeaders)) blocked.headers.set(k, v);
      return blocked;
    }
  }

  const res = NextResponse.next();
  res.headers.set('x-request-id', requestId);
  for (const [k, v] of Object.entries(rlHeaders)) res.headers.set(k, v);

  if (isAllowedOrigin && origin) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Credentials', 'true');
    res.headers.set('Vary', 'Origin');
  }
  return res;
}

export const config = {
  matcher: ['/api/:path*'],
};
