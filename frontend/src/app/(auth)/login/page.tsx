import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <AuthSplitLayout
      headline="Quiet clarity over every statement you upload."
      description="No bank credentials required. Import a CSV, review AI-assigned categories that learn from your corrections, and stay ahead of monthly limits at 80% and 100%."
    >
      <LoginForm />
    </AuthSplitLayout>
  );
}
