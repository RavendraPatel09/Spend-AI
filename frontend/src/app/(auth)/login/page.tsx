'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { LoginForm } from '@/components/auth/LoginForm';

export default function LoginPage() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[42%_58%]">
      {/* Left editorial ledger column */}
      <aside className="flex flex-col justify-between bg-pine px-6 py-8 text-[#F6F3EE] sm:px-10 lg:min-h-screen lg:px-12 lg:py-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-xl font-medium tracking-[-0.015em] text-[#FFFEFB] focus-visible:outline-[#F6F3EE]"
          >
            SpendWise<span className="text-[#95B8A6]">.</span>
          </Link>
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#B7CEC2]">
            Personal Ledger
          </span>
        </div>

        <div className="hidden lg:block max-w-sm">
          <p className="font-display text-[34px] leading-[1.18] font-normal tracking-[-0.02em] text-[#FFFEFB]">
            Quiet clarity over every statement you upload.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[#C9DBD1]">
            No bank credentials required. Import a CSV, review AI-assigned categories that learn from
            your corrections, and stay ahead of monthly limits at 80% and 100%.
          </p>

          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-[#2E5B47] pt-6">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.12em] text-[#95B8A6]">
                Alert thresholds
              </dt>
              <dd className="mt-1 font-sans text-2xl font-medium tabular-nums text-[#FFFEFB]">
                80% / 100%
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.12em] text-[#95B8A6]">
                Bank logins stored
              </dt>
              <dd className="mt-1 font-sans text-2xl font-medium tabular-nums text-[#FFFEFB]">
                0
              </dd>
            </div>
          </dl>
        </div>

        <div className="hidden lg:flex items-center justify-between border-t border-[#2E5B47] pt-5 text-xs text-[#95B8A6]">
          <span>Scoped strictly to your account</span>
          <span>CSV · AI · Budgets</span>
        </div>
      </aside>

      {/* Right warm-paper form canvas — intentionally asymmetric left-weighted padding */}
      <main className="flex flex-1 items-center px-6 py-12 sm:px-12 lg:px-20 xl:px-24">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="w-full"
        >
          <LoginForm />
        </motion.div>
      </main>
    </div>
  );
}
