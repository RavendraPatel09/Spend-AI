import {
  checkRateLimit,
  RATE_LIMITS,
  rateLimitHeaders,
  rateLimitResponse,
  resetRateLimitStore,
} from '@/lib/rate-limit';

describe('rate-limit (TC-SEC-04)', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('allows requests up to the limit and blocks excess attempts with Retry-After', () => {
    const now = 1_000_000;
    for (let i = 0; i < 3; i++) {
      const res = checkRateLimit({ key: 'login:test@example.com', limit: 3, windowMs: 60_000, now });
      expect(res.allowed).toBe(true);
      expect(res.limit).toBe(3);
      expect(res.remaining).toBe(2 - i);
    }

    const blocked = checkRateLimit({
      key: 'login:test@example.com',
      limit: 3,
      windowMs: 60_000,
      now: now + 1000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const headers = rateLimitHeaders(blocked);
    expect(headers['X-RateLimit-Limit']).toBe('3');
    expect(headers['X-RateLimit-Remaining']).toBe('0');
    expect(headers['Retry-After']).toBeDefined();

    const response = rateLimitResponse(blocked);
    expect(response.status).toBe(429);

    // Window expires -> allowed again
    const afterWindow = checkRateLimit({
      key: 'login:test@example.com',
      limit: 3,
      windowMs: 60_000,
      now: now + 61_000,
    });
    expect(afterWindow.allowed).toBe(true);
  });

  it('exposes named presets for auth, upload, categorize, chat, and general API routes', () => {
    expect(RATE_LIMITS.authRegister.limit).toBe(5);
    expect(RATE_LIMITS.authLogin.limit).toBe(10);
    expect(RATE_LIMITS.upload.limit).toBe(10);
    expect(RATE_LIMITS.categorize.limit).toBe(10);
    expect(RATE_LIMITS.chat.limit).toBe(20);
    expect(RATE_LIMITS.api.limit).toBe(60);
  });
});
