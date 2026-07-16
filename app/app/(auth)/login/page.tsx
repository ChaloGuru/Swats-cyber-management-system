"use client";

import { Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/branding")
      .then((r) => r.json())
      .then((data) => setLogoUrl(data.companyLogoUrl))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: form.get("identifier"),
      password: form.get("password"),
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      setError("Invalid credentials. Contact your Super Admin if you've forgotten your password.");
      return;
    }
    router.push(params.get("callbackUrl") ?? "/dashboard");
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="fixed inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute -top-[10%] -right-[5%] w-[40%] h-[40%] rounded-full bg-secondary-fixed opacity-20 blur-[120px]" />
        <div className="absolute -bottom-[10%] -left-[5%] w-[40%] h-[40%] rounded-full bg-primary-fixed opacity-20 blur-[120px]" />
      </div>
      <div className="w-full max-w-[420px]">
        <div className="text-center mb-10">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Company logo"
              className="w-16 h-16 rounded-xl mx-auto mb-4 shadow-sm object-contain bg-white"
            />
          ) : (
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary mb-4 shadow-sm">
              <span className="material-symbols-outlined text-white text-[32px]">shield_lock</span>
            </div>
          )}
          <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
            Swats Cyber Services
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-2">
            Enterprise Access Portal
          </p>
        </div>

        <div className="bg-white rounded-xl p-8 md:p-10 border border-outline-variant shadow-sm">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label
                className="font-label-bold text-label-bold text-on-surface-variant uppercase tracking-wider block"
                htmlFor="identifier"
              >
                Email
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[20px]">
                  person
                </span>
                <input
                  autoFocus
                  className="w-full pl-10 pr-4 py-3 bg-white border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/10 outline-none transition-all"
                  id="identifier"
                  name="identifier"
                  placeholder="you@swatscyber.co.ke"
                  required
                  type="email"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label
                className="font-label-bold text-label-bold text-on-surface-variant uppercase tracking-wider block"
                htmlFor="password"
              >
                Password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[20px]">
                  lock
                </span>
                <input
                  className="w-full pl-10 pr-12 py-3 bg-white border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/10 outline-none transition-all"
                  id="password"
                  name="password"
                  placeholder="••••••••"
                  required
                  type={showPassword ? "text" : "password"}
                />
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <p className="text-body-sm text-error bg-error-container/40 border border-error/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              className="w-full bg-primary hover:bg-primary-container text-white font-label-bold text-body-lg py-4 rounded-lg shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Secure Login"}
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-outline-variant flex items-center justify-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-tertiary">verified_user</span>
            <p className="font-label-bold text-[11px] uppercase tracking-widest">
              Authorized Access Only — Accounts provisioned by Super Admin
            </p>
          </div>
        </div>

        <footer className="mt-8 text-center space-y-2">
          <p className="font-body-sm text-body-sm text-outline">
            © {new Date().getFullYear()} Swats Cyber Services. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}
