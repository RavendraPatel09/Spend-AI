import { AuthSplitLayout } from '@/components/auth/AuthSplitLayout';
import { SignupForm } from '@/components/auth/SignupForm';

export default function SignupPage() {
  return (
    <AuthSplitLayout
      eyebrow="Create Ledger"
      headline="Your spending history, organized on your terms."
      description="Create an account in under a minute. Every transaction, category rule, budget, and conversation stays strictly isolated to your profile."
    >
      <SignupForm />
    </AuthSplitLayout>
  );
}
