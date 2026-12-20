import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'SpendWise AI — Smart Personal Finance & Budget Coach',
  description:
    'Upload bank CSVs, auto-categorize spending with AI, track monthly budgets with smart 80%/100% alerts, and chat with your finances privately.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased overflow-x-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
