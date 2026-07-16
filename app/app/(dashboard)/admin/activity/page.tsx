"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";

type LogEntry = {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  entity: string;
  entityId: string | null;
  timestamp: string;
  afterJson: { reason?: string; originalAmount?: string } | null;
};

type AdminOption = { id: string; name: string };

const ACTION_ICONS: Record<string, string> = {
  create: "add_circle",
  update: "edit",
  "price-change": "sell",
  "negotiated-price": "handshake",
  activate: "check_circle",
  deactivate: "block",
  disable: "block",
  enable: "check_circle",
  cancel: "cancel",
  void: "block",
  delete: "delete_forever",
  "stock-in": "arrow_downward",
  "stock-out": "arrow_upward",
  "reset-password": "key",
  "manual-mpesa-confirm": "smartphone",
};

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [admins, setAdmins] = useState<AdminOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminId, setAdminId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (adminId) params.set("adminId", adminId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const res = await fetch(`/api/admin/activity?${params.toString()}`);
    setLogs(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((all: AdminOption[]) => setAdmins(all));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Topbar title="System Activity Log" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop max-w-5xl mx-auto space-y-4">
        <div className="flex flex-wrap items-end gap-3 no-print">
          <div>
            <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
              Admin
            </label>
            <select
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              className="px-3 py-2 border border-outline-variant rounded-lg text-body-sm"
            >
              <option value="">All admins</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
              From
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-2 border border-outline-variant rounded-lg text-body-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
              To
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-2 border border-outline-variant rounded-lg text-body-sm"
            />
          </div>
          <button onClick={load} className="px-4 py-2 bg-primary text-white rounded-lg font-label-bold text-sm">
            Apply
          </button>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="divide-y divide-outline-variant">
            {loading && <p className="px-6 py-8 text-center text-on-surface-variant">Loading…</p>}
            {!loading && logs.length === 0 && (
              <p className="px-6 py-8 text-center text-on-surface-variant">No activity recorded yet.</p>
            )}
            {logs.map((log) => {
              const isVoid = log.action === "void" || log.action === "delete";
              return (
                <div
                  key={log.id}
                  className={`px-6 py-4 flex items-start gap-3 hover:bg-surface-container-lowest ${
                    isVoid ? "bg-error-container/20" : ""
                  }`}
                >
                  <span
                    className={`material-symbols-outlined mt-0.5 ${isVoid ? "text-error" : "text-primary"}`}
                  >
                    {ACTION_ICONS[log.action] ?? "history"}
                  </span>
                  <div className="flex-1">
                    <p className="text-body-sm text-on-surface">
                      <span className="font-semibold">{log.adminName}</span>{" "}
                      <span className={isVoid ? "text-error font-semibold" : "text-on-surface-variant"}>
                        {log.action.replace(/-/g, " ")}
                      </span>{" "}
                      <span className="font-semibold">{log.entity.replace(/_/g, " ")}</span>
                    </p>
                    {isVoid && log.afterJson && (
                      <p className="text-xs text-error mt-0.5">
                        Original amount: {log.afterJson.originalAmount ? formatKES(log.afterJson.originalAmount) : "—"}
                        {" · "}Reason: {log.afterJson.reason ?? "—"}
                      </p>
                    )}
                    <p className="text-xs text-on-surface-variant">
                      {new Date(log.timestamp).toLocaleString("en-KE")}
                      {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
