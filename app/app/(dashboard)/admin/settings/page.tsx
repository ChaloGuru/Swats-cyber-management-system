"use client";

import { useEffect, useRef, useState } from "react";
import { Topbar } from "@/components/topbar";

export default function CompanySettingsPage() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/settings");
    const data = await res.json();
    setLogoUrl(data.companyLogoUrl ?? null);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setMessage({ type: "error", text: "Logo image must be under 2MB." });
      return;
    }
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyLogoUrl: dataUrl }),
    });
    if (res.ok) {
      setMessage({ type: "ok", text: "Logo updated. It will now appear on the login page, sidebar, and exported reports/receipts." });
      load();
    } else {
      const data = await res.json();
      setMessage({ type: "error", text: data.error ?? "Failed to upload logo." });
    }
  }

  return (
    <>
      <Topbar title="Company Settings" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop max-w-xl mx-auto space-y-6">
        <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-6 space-y-4">
          <h3 className="text-lg font-semibold text-on-surface">Company Logo</h3>
          <p className="text-sm text-on-surface-variant">
            Uploaded once here, this logo is shown on the login page, the sidebar header, and on
            every exported PDF report and printed receipt.
          </p>

          {loading ? (
            <p className="text-sm text-on-surface-variant">Loading…</p>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-lg border border-outline-variant bg-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="Company logo" className="w-full h-full object-contain" />
                ) : (
                  <span className="material-symbols-outlined text-outline text-[32px]">image</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-primary text-white font-semibold text-sm"
              >
                {logoUrl ? "Change Logo" : "Upload Logo"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          )}

          {message && (
            <p className={`text-sm ${message.type === "error" ? "text-error" : "text-green-700"}`}>
              {message.text}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
