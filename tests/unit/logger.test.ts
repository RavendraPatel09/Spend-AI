import { logger, logRequest } from '@/lib/logger';

describe('logger (TC-OBS-01)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('emits structured JSON and redacts sensitive metadata keys', () => {
    const infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});

    logger.info('auth_login_success', {
      userId: 'user-1',
      requestId: 'req-123',
      meta: { provider: 'credentials', password: 'secret-value', apiKey: 'sk-1234' },
    });

    expect(infoSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(infoSpy.mock.calls[0][0] as string);
    expect(parsed.level).toBe('info');
    expect(parsed.event).toBe('auth_login_success');
    expect(parsed.userId).toBe('user-1');
    expect(parsed.requestId).toBe('req-123');
    expect(parsed.meta.provider).toBe('credentials');
    expect(parsed.meta.password).toBe('[REDACTED]');
    expect(parsed.meta.apiKey).toBe('[REDACTED]');
  });

  it('logs HTTP requests with appropriate severity level based on status code', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    logRequest({ method: 'POST', path: '/api/chat', status: 429, durationMs: 12, ip: '127.0.0.1' });
    logRequest({ method: 'POST', path: '/api/chat', status: 500, durationMs: 45, ip: '127.0.0.1' });

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(errSpy).toHaveBeenCalledTimes(1);
  });
});
