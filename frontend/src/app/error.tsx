'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(JSON.stringify({ event: 'frontend_error_boundary', message: error.message }));
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-canvas px-6 py-16">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-8 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-danger">
          Something went wrong
        </p>
        <h1 className="mt-2 font-display text-2xl font-medium text-ink">
          We couldn’t load this view
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          An unexpected error occurred while rendering this page. Your saved data is safe.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => reset()}>Try again</Button>
          <Button variant="outline" onClick={() => window.location.assign('/dashboard')}>
            Go to overview
          </Button>
        </div>
      </div>
    </div>
  );
}
