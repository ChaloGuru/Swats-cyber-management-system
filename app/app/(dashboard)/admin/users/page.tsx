"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";

type Admin = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "admin" | "superadmin";
  status: "active" | "disabled";
  mustResetPassword: boolean;
  createdAt: string;
};

export default function AdminUsersPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    setAdmins(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleStatus(a: Admin) {
    await fetch(`/api/admin/users/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: a.status === "active" ? "disabled" : "active" }),
    });
    load();
  }

  async function resetPassword(a: Admin) {
    const res = await fetch(`/api/admin/users/${a.id}/reset-password`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setNotice(`New temporary password for ${a.name}: ${data.tempPassword}`);
    }
    load();
  }

  return (
    <>
      <Topbar title="Admin Management" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-4 max-w-5xl mx-auto">
        {notice && (
          <div className="bg-secondary-fixed text-on-secondary-fixed-variant px-4 py-3 rounded-lg flex items-center justify-between">
            <span className="text-body-sm">{notice}</span>
            <button onClick={() => setNotice(null)}>
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}
        <div className="flex justify-end">
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Add Admin
          </button>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs">Name</th>
                <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs">Email</th>
                <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs">Status</th>
                <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">Loading…</td>
                </tr>
              )}
              {!loading && admins.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">No admin accounts yet.</td>
                </tr>
              )}
              {admins.map((a) => (
                <tr key={a.id} className="hover:bg-surface-container-lowest transition-colors">
                  <td className="px-6 py-4 font-body-sm text-on-surface font-semibold">
                    {a.name} {a.role === "superadmin" && <span className="text-xs text-secondary">(Super Admin)</span>}
                  </td>
                  <td className="px-6 py-4 font-body-sm text-outline">{a.email}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-label-bold ${
                        a.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    {a.role !== "superadmin" && (
                      <>
                        <button
                          onClick={() => resetPassword(a)}
                          className="px-2 py-1 rounded text-xs font-label-bold bg-surface-container-high text-primary"
                        >
                          Reset Password
                        </button>
                        <button
                          onClick={() => toggleStatus(a)}
                          className={`px-2 py-1 rounded text-xs font-label-bold ${
                            a.status === "active" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                          }`}
                        >
                          {a.status === "active" ? "Deactivate" : "Reactivate"}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      {addOpen && (
        <AddAdminModal
          onClose={() => setAddOpen(false)}
          onSaved={(tempPassword, email) => {
            setAddOpen(false);
            setNotice(`Admin created (${email}). Temporary password: ${tempPassword}`);
            load();
          }}
        />
      )}
    </>
  );
}

function AddAdminModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (tempPassword: string, email: string) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone: phone || undefined }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to create admin.");
      return;
    }
    onSaved(data.tempPassword, data.email);
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md font-bold text-primary">Add Admin</h3>
            <button onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-4" onSubmit={handleSubmit}>
            <input required placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            <input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            {error && <p className="text-error text-body-sm">{error}</p>}
            <p className="text-xs text-on-surface-variant">
              A temporary password will be generated. The admin must change it on first login.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-outline-variant font-label-bold text-on-surface-variant">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-white font-label-bold disabled:opacity-60">{saving ? "Creating…" : "Create Admin"}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
