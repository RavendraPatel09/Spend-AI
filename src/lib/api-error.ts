import { NextResponse } from 'next/server';

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL_ERROR';

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  extra?: { details?: unknown; headers?: HeadersInit },
) {
  return NextResponse.json(
    {
      error: { code, message },
      ...(extra?.details !== undefined ? { details: extra.details } : {}),
    },
    { status, headers: extra?.headers },
  );
}
