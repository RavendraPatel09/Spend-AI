'use client';

import * as React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '@/components/ui';
import { GoogleIcon } from './GoogleIcon';
import { signupSchema, type SignupFormValues } from '@/lib/validation/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

export function SignupForm() {
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: SignupFormValues) {
    setFormError(null);

    try {
      const endpoint = API_BASE_URL ? `${API_BASE_URL}/api/auth/register` : '/api/auth/register';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
        }),
      });

      if (!response.ok) {
        if (response.status === 409) {
          setFormError('An account with that email already exists. Try signing in instead.');
          return;
        }
        if (response.status === 404) {
          setFormError(
            'Unable to reach the registration API. Set NEXT_PUBLIC_API_URL or start the backend service.',
          );
          return;
        }
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setFormError(payload?.error ?? 'Could not create your account. Please try again.');
        return;
      }

      toast.success('Account created. Sign in to open your ledger.');
      window.location.assign('/login');
    } catch {
      setFormError('Network error. Check your connection and try again.');
    }
  }

  function handleGoogleSignup() {
    setFormError(null);
    setGoogleLoading(true);
    const oauthUrl = API_BASE_URL
      ? `${API_BASE_URL}/api/auth/signin/google`
      : '/api/auth/signin/google';
    window.location.assign(oauthUrl);
  }

  return (
    <div className="w-full max-w-[420px]">
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-subtle">
          New account
        </p>
        <h1 className="mt-2 font-display text-[32px] leading-[1.15] font-medium tracking-[-0.02em] text-ink">
          Open your ledger
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Set up a private workspace to import statements, track category limits, and query your
          own spending.
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        fullWidth
        loading={googleLoading}
        disabled={isSubmitting}
        onClick={handleGoogleSignup}
      >
        {!googleLoading && <GoogleIcon className="h-4 w-4 shrink-0" />}
        Continue with Google
      </Button>

      <div className="my-6 flex items-center gap-3" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-subtle">
          or register with email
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
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Jordan Patel"
          error={errors.name?.message}
          disabled={isSubmitting || googleLoading}
          {...register('name')}
        />

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@domain.com"
          error={errors.email?.message}
          disabled={isSubmitting || googleLoading}
          {...register('email')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          hint="Use 8 or more characters with a mix of letters and numbers."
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

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Repeat your password"
          error={errors.confirmPassword?.message}
          disabled={isSubmitting || googleLoading}
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting}
          disabled={googleLoading}
          className="mt-2"
        >
          Create account
        </Button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-sm text-ink-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-pine hover:underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
