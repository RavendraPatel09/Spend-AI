'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '@/components/ui';
import { GoogleIcon } from './GoogleIcon';
import { loginSchema, type LoginFormValues } from '@/lib/validation/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

export function LoginForm() {
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);

    try {
      const endpoint = API_BASE_URL ? `${API_BASE_URL}/api/auth/callback/credentials` : '/api/auth/callback/credentials';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        if (response.status === 401) {
          setFormError('That email and password combination did not match an account.');
          return;
        }
        if (response.status === 404) {
          // Graceful feedback when the standalone frontend runs before the backend URL is configured
          setFormError(
            'Unable to reach the authentication service. Connect NEXT_PUBLIC_API_URL or start the backend API to sign in.',
          );
          return;
        }
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setFormError(payload?.error ?? 'We could not sign you in right now. Please try again.');
        return;
      }

      toast.success('Signed in successfully.');
      window.location.assign('/dashboard');
    } catch {
      setFormError('Network error. Check your connection and try again.');
    }
  }

  async function handleGoogleSignIn() {
    setFormError(null);
    setGoogleLoading(true);

    try {
      const oauthUrl = API_BASE_URL
        ? `${API_BASE_URL}/api/auth/signin/google`
        : '/api/auth/signin/google';

      // Probe gently if API base is configured; otherwise direct user to the NextAuth endpoint
      window.location.assign(oauthUrl);
    } catch {
      setGoogleLoading(false);
      setFormError('Google sign-in could not be initiated. Please try again.');
    }
  }

  return (
    <div className="w-full max-w-[400px]">
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">
          Member access
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-ink">
          Sign in to your ledger
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Review your categorized spending, budget thresholds, and monthly coaching notes.
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        fullWidth
        loading={googleLoading}
        disabled={isSubmitting}
        onClick={handleGoogleSignIn}
        className="font-medium"
      >
        {!googleLoading && <GoogleIcon className="h-4 w-4 shrink-0" />}
        Continue with Google
      </Button>

      <div className="my-6 flex items-center gap-3" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-subtle">
          or use email
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-3 text-xs leading-relaxed text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@domain.com"
          error={errors.email?.message}
          disabled={isSubmitting || googleLoading}
          {...register('email')}
        />

        <div className="space-y-1">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            disabled={isSubmitting || googleLoading}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="flex h-8 w-8 items-center justify-center rounded-md text-ink-subtle hover:bg-surface-muted hover:text-ink cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            }
            {...register('password')}
          />
          <div className="flex justify-end pt-1">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-pine hover:underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          disabled={googleLoading}
          className="mt-2"
        >
          Sign in
        </Button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-sm text-ink-muted">
        New to SpendWise?{' '}
        <Link
          href="/signup"
          className="font-medium text-pine hover:underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
