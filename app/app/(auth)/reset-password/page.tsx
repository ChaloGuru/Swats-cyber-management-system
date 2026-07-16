"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/account/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong.");
      return;
    }
    await signOut({ callbackUrl: "/login" });
    router.push("/login");
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-surface">
      <div className="w-full max-w-[420px] bg-white rounded-xl p-8 md:p-10 border border-outline-variant shadow-sm">
        <h1 className="font-headline-lg text-headline-lg text-primary mb-2">Set a New Password</h1>
        <p className="text-body-sm text-on-surface-variant mb-6">
          For security, you must set your own password before continuing.
        </p>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <input
            type="password"
            required
            minLength={8}
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-outline-variant rounded-lg text-body-sm outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/10"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-outline-variant rounded-lg text-body-sm outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/10"
          />
          {error && <p className="text-body-sm text-error">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-container text-white font-label-bold py-3 rounded-lg disabled:opacity-60"
          >
            {loading ? "Saving…" : "Save & Continue"}
          </button>
        </form>
      </div>
    </main>
  );
}
