export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEvent {
  level: LogLevel;
  event: string;
  userId?: string;
  meta?: Record<string, string | number | boolean | null | undefined>;
}

/**
 * Structured JSON logger for key application events.
 * Avoids logging secrets, raw passwords, or full transaction dumps.
 */
export function logEvent({ level, event, userId, meta }: LogEvent): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(userId ? { userId } : {}),
    ...(meta ? { meta } : {}),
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
