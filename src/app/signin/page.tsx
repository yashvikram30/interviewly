import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthGate, AuthSkeleton } from "@/components/auth-gate";
import { LogoMark } from "@/components/logo-mark";
import { SignInButtons } from "@/components/signin-buttons";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <AuthGate>
        <main className="auth">
          <aside className="auth-aside">
            <Link className="auth-brand" href="/">
              <span className="logo" aria-hidden="true">
                <LogoMark />
              </span>
              Interviewly
            </Link>
            <div className="auth-pitch">
              <h2>Keep your progress in Learn and Debug.</h2>
              <ul className="auth-points">
                <li>Your course days, notes and revision history, saved to your account.</li>
                <li>Every Debug case you solve or review, with your reports.</li>
                <li>Pick up on any device, right where you left off.</li>
              </ul>
            </div>
            <p className="auth-foot">Free and open. No password to remember.</p>
          </aside>

          <section className="auth-main" aria-labelledby="auth-h">
            <div className="auth-card">
              <h1 id="auth-h">Sign in or create an account</h1>
              {/* useSearchParams (for ?next) needs a Suspense boundary so the page can still prerender. */}
              <Suspense fallback={null}>
                <SignInButtons />
              </Suspense>
              <p className="auth-note">Without an account, everything stays in this browser.</p>
            </div>
          </section>
        </main>
      </AuthGate>
    </Suspense>
  );
}
