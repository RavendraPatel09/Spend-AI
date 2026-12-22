export type LogLevel = 'info' | 'warn' | 'error';

export type LogMeta = Record<string, string | number | boolean | null | undefined>;

export interface LogEvent {
  level: LogLevel;
  event: string;
  userId?: string;
  requestId?: string;
  meta?: LogMeta;
}

const SENSITIVE_KEY_PATTERN = /(password|secret|token|authorization|apikey|api_key|cookie)/i;

function redactMeta(meta?: LogMeta): LogMeta | undefined {
  if (!meta) return undefined;
  const cleaned: LogMeta = {};
  for (const [key, value] of Object.entries(meta)) {
    cleaned[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : value;
  }
  return cleaned;
}

/**
 * Structured JSON logger for key application & security events.
 * Redacts sensitive keys automatically and never logs raw transaction dumps.
 */
export function logEvent({ level, event, userId, requestId, meta }: LogEvent): void {
  const safeMeta = redactMeta(meta);
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(requestId ? { requestId } : {}),
    ...(userId ? { userId } : {}),
    ...(safeMeta ? { meta: safeMeta } : {}),
  };

  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info(event: string, ctx?: Omit<LogEvent, 'level' | 'event'>) {
    logEvent({ level: 'info', event, ...ctx });
  },
  warn(event: string, ctx?: Omit<LogEvent, 'level' | 'event'>) {
    logEvent({ level: 'warn', event, ...ctx });
  },
  error(event: string, ctx?: Omit<LogEvent, 'level' | 'event'>) {
    logEvent({ level: 'error', event, ...ctx });
  },
};

export function logRequest(params: {
  method: string;
  path: string;
  status: number;
  durationMs: number;
  ip?: string;
  userId?: string;
  requestId?: string;
}): void {
  logEvent({
    level: params.status >= 500 ? 'error' : params.status >= 400 ? 'warn' : 'info',
    event: 'http_request',
    userId: params.userId,
    requestId: params.requestId,
    meta: {
      method: params.method,
      path: params.path,
      status: params.status,
      durationMs: params.durationMs,
      ip: params.ip,
    },
  });
}
