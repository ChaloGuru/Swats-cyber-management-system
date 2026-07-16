"use client";

import { useEffect, useRef, useState } from "react";
import { Topbar } from "@/components/topbar";

type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "admin" | "superadmin";
  status: string;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );

  async function load() {
    setLoading(true);
    const res = await fetch("/api/account/me");
    const data = await res.json();
    setProfile(data);
    setName(data.name ?? "");
    setEmail(data.email ?? "");
    setPhone(data.phone ?? "");
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);
    const res = await fetch("/api/account/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone: phone || undefined }),
    });
    setSavingProfile(false);
    const data = await res.json();
    if (!res.ok) {
      setProfileMessage({ type: "error", text: data.error ?? "Failed to save." });
      return;
    }
    setProfileMessage({ type: "ok", text: "Profile updated." });
    load();
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setProfileMessage({ type: "error", text: "Image must be under 2MB." });
      return;
    }
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const res = await fetch("/api/account/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: dataUrl }),
    });
    if (res.ok) {
      setProfileMessage({ type: "ok", text: "Profile photo updated." });
      load();
    } else {
      setProfileMessage({ type: "error", text: "Failed to upload photo." });
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMessage(null);
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: "error", text: "New passwords do not match." });
      return;
    }
    setSavingPassword(true);
    const res = await fetch("/api/account/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setSavingPassword(false);
    const data = await res.json();
    if (!res.ok) {
      setPasswordMessage({ type: "error", text: data.error ?? "Failed to change password." });
      return;
    }
    setPasswordMessage({ type: "ok", text: "Password changed." });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  const initials = (profile?.name ?? "")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <Topbar title="My Profile" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop max-w-2xl mx-auto space-y-6">
        {loading && <p className="text-on-surface-variant">Loading…</p>}

        {!loading && profile && (
          <>
            <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-6 space-y-6">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-20 h-20 rounded-full overflow-hidden bg-primary-fixed-dim flex items-center justify-center text-primary font-bold text-2xl shrink-0 group"
                  title="Change photo"
                >
                  {profile.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                  <span className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="material-symbols-outlined text-[20px]">photo_camera</span>
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <div>
                  <p className="text-lg font-semibold text-on-surface">{profile.name}</p>
                  <p className="text-sm text-on-surface-variant capitalize">{profile.role}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm border-t border-outline-variant pt-4">
                <div>
                  <p className="text-xs text-on-surface-variant uppercase font-label-bold">Account Created</p>
                  <p className="text-on-surface">
                    {new Date(profile.createdAt).toLocaleString("en-KE")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant uppercase font-label-bold">Last Login</p>
                  <p className="text-on-surface">
                    {profile.lastLoginAt
                      ? new Date(profile.lastLoginAt).toLocaleString("en-KE")
                      : "This session"}
                  </p>
                </div>
              </div>

              <form className="space-y-4 border-t border-outline-variant pt-4" onSubmit={saveProfile}>
                <div>
                  <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                    Phone
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                  />
                </div>
                {profileMessage && (
                  <p className={`text-sm ${profileMessage.type === "error" ? "text-error" : "text-green-700"}`}>
                    {profileMessage.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-lg bg-primary text-white font-semibold text-sm disabled:opacity-60"
                >
                  {savingProfile ? "Saving…" : "Save Changes"}
                </button>
              </form>
            </div>

            <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-6 space-y-4">
              <h3 className="text-lg font-semibold text-on-surface">Change Password</h3>
              <form className="space-y-4" onSubmit={savePassword}>
                <input
                  required
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
                />
                {passwordMessage && (
                  <p className={`text-sm ${passwordMessage.type === "error" ? "text-error" : "text-green-700"}`}>
                    {passwordMessage.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-4 py-2 rounded-lg bg-secondary text-on-secondary font-semibold text-sm disabled:opacity-60"
                >
                  {savingPassword ? "Saving…" : "Change Password"}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </>
  );
}
