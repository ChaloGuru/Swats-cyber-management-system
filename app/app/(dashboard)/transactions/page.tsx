"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/topbar";
import { formatKES, formatDateTime } from "@/lib/format";
import { useToast } from "@/components/toast-context";

type TxItem = {
  id: string;
  serviceName: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
};

type Transaction = {
  id: string;
  adminId: string;
  date: string;
  paymentMethod: "cash" | "mpesa";
  mpesaCode: string | null;
  total: string;
  status: string;
  voidReason: string | null;
  voidedAt: string | null;
  items: TxItem[];
};

type Filter = "all" | "cash" | "mpesa" | "voided";

export default function TransactionHistoryPage() {
  const { data: session } = useSession();
  const notify = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showPerService, setShowPerService] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter === "cash" || filter === "mpesa") params.set("paymentMethod", filter);
    if (filter === "voided") params.set("status", "voided");
    const res = await fetch(`/api/transactions?${params.toString()}`);
    setTransactions(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    fetch("/api/branding")
      .then((r) => r.json())
      .then((data) => setLogoUrl(data.companyLogoUrl))
      .catch(() => {});
  }, []);

  const completedTx = useMemo(
    () => transactions.filter((t) => t.status === "completed"),
    [transactions]
  );

  const overallTotal = completedTx.reduce((sum, t) => sum + Number(t.total), 0);

  const perService = useMemo(() => {
    const map = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const t of completedTx) {
      for (const item of t.items) {
        const existing = map.get(item.serviceName) ?? { name: item.serviceName, quantity: 0, revenue: 0 };
        existing.quantity += Number(item.quantity);
        existing.revenue += Number(item.lineTotal);
        map.set(item.serviceName, existing);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [completedTx]);

  function canVoid(t: Transaction) {
    if (!session?.user) return false;
    if (t.status === "voided") return false;
    return session.user.role === "superadmin" || session.user.id === t.adminId;
  }

  function canDelete(t: Transaction) {
    if (!session?.user) return false;
    if (t.status !== "voided") return false;
    return session.user.role === "superadmin" || session.user.id === t.adminId;
  }

  async function deleteVoided(t: Transaction) {
    const confirmed = window.confirm(
      "This will permanently remove this transaction from view. Continue?"
    );
    if (!confirmed) return;
    const res = await fetch(`/api/transactions/${t.id}`, { method: "DELETE" });
    if (res.ok) {
      notify(`Transaction deleted — ${formatKES(t.total)}`, "info");
      setExpanded(null);
      load();
    } else {
      const data = await res.json();
      notify(data.error ?? "Failed to delete transaction.", "error");
    }
  }

  function serviceSummary(t: Transaction) {
    if (t.items.length === 0) return "—";
    if (t.items.length === 1) return t.items[0].serviceName;
    return `${t.items[0].serviceName} +${t.items.length - 1} more`;
  }

  return (
    <>
      <Topbar title="Transaction History" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-4 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center gap-2 no-print">
          {(["all", "cash", "mpesa", "voided"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-label-bold uppercase border ${
                filter === f
                  ? f === "voided"
                    ? "bg-error text-white border-error"
                    : "bg-primary text-white border-primary"
                  : "bg-white text-on-surface-variant border-outline-variant"
              }`}
            >
              {f}
            </button>
          ))}
          <button
            onClick={() => setShowPerService((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-label-bold uppercase border ${
              showPerService
                ? "bg-secondary text-on-secondary border-secondary"
                : "bg-white text-on-surface-variant border-outline-variant"
            }`}
          >
            Per-Service Totals
          </button>
          <button
            onClick={() => window.print()}
            className="ml-auto px-3 py-1.5 rounded-lg text-xs font-label-bold uppercase border border-outline-variant flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            Print
          </button>
        </div>

        {/* Header block: visible on screen AND print, so a printed page always
            states what filter/date it covers and when it was generated. */}
        <div className="flex items-center gap-3 pb-2 border-b border-outline-variant">
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="w-10 h-10 object-contain shrink-0" />
          )}
          <div>
            <h1 className="text-lg font-bold text-primary">
              Swats Cyber Services — Transaction History
              {filter !== "all" && ` (${filter.toUpperCase()} only)`}
            </h1>
            <p className="text-xs text-on-surface-variant">
              Generated {new Date().toLocaleString("en-KE")}
            </p>
          </div>
        </div>

        {filter !== "voided" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter">
            <div className="bg-white p-4 rounded-lg border border-outline-variant shadow-sm">
              <p className="text-xs font-label-bold text-on-surface-variant uppercase mb-1">Filter</p>
              <p className="text-lg font-bold text-on-surface capitalize">{filter}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-outline-variant shadow-sm">
              <p className="text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                Completed Transactions
              </p>
              <p className="text-lg font-bold text-on-surface">{completedTx.length}</p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-outline-variant shadow-sm">
              <p className="text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                Overall Total
              </p>
              <p className="font-mono-stats text-lg font-bold text-primary">{formatKES(overallTotal)}</p>
            </div>
          </div>
        )}

        {filter === "voided" && (
          <div className="bg-error-container/30 border border-error/20 rounded-lg p-4 text-sm text-on-error-container flex items-center gap-2">
            <span className="material-symbols-outlined text-error">warning</span>
            Voided transactions are excluded from revenue totals and reports. Shown here for
            transparency only.
          </div>
        )}

        {showPerService && (
          <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-3 border-b border-outline-variant">
              <h3 className="text-sm font-semibold text-on-surface">Per-Service Totals</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline-variant">
                  <tr>
                    <th className="px-6 py-2 text-xs font-label-bold text-on-surface-variant uppercase">
                      Service
                    </th>
                    <th className="px-6 py-2 text-xs font-label-bold text-on-surface-variant uppercase text-right">
                      Qty
                    </th>
                    <th className="px-6 py-2 text-xs font-label-bold text-on-surface-variant uppercase text-right">
                      Revenue
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {perService.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-6 text-center text-on-surface-variant text-sm">
                        No completed transactions in this view.
                      </td>
                    </tr>
                  )}
                  {perService.map((s) => (
                    <tr key={s.name}>
                      <td className="px-6 py-2 text-sm">{s.name}</td>
                      <td className="px-6 py-2 text-right font-mono-stats text-sm">{s.quantity}</td>
                      <td className="px-6 py-2 text-right font-mono-stats text-sm">
                        {formatKES(s.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Date/Time
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Service
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Payment
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    Amount
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Status
                  </th>
                  <th className="px-6 py-3 w-8 no-print" />
                  <th className="px-6 py-3 w-8 no-print" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading && (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-on-surface-variant">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-on-surface-variant">
                      No transactions found.
                    </td>
                  </tr>
                )}
                {transactions.map((t) => {
                  const isVoided = t.status === "voided";
                  return (
                    <>
                      <tr
                        key={t.id}
                        className={`hover:bg-surface-container-lowest transition-colors cursor-pointer ${
                          isVoided ? "opacity-60" : ""
                        }`}
                        onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                      >
                        <td
                          className={`px-6 py-4 text-body-sm text-on-surface whitespace-nowrap ${
                            isVoided ? "line-through" : ""
                          }`}
                        >
                          {formatDateTime(t.date)}
                        </td>
                        <td className={`px-6 py-4 text-body-sm text-on-surface ${isVoided ? "line-through" : ""}`}>
                          {serviceSummary(t)}
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-2 py-1 bg-surface-container-high rounded text-[10px] font-label-bold uppercase">
                            {t.paymentMethod}
                          </span>
                        </td>
                        <td
                          className={`px-6 py-4 font-mono-stats text-right ${isVoided ? "line-through" : ""}`}
                        >
                          {formatKES(t.total)}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="px-6 py-4 text-on-surface-variant no-print">
                          <a
                            href={`/transactions/${t.id}/receipt`}
                            onClick={(e) => e.stopPropagation()}
                            title="Print / download receipt"
                            className="hover:text-secondary"
                          >
                            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
                          </a>
                        </td>
                        <td className="px-6 py-4 text-on-surface-variant no-print">
                          <span className="material-symbols-outlined text-[18px]">
                            {expanded === t.id ? "expand_less" : "expand_more"}
                          </span>
                        </td>
                      </tr>
                      {expanded === t.id && (
                        <tr>
                          <td colSpan={7} className="px-6 py-4 bg-surface-container-low">
                            <table className="w-full text-body-sm">
                              <tbody>
                                {t.items.map((i) => (
                                  <tr key={i.id}>
                                    <td className="py-1 text-on-surface">{i.serviceName}</td>
                                    <td className="py-1 text-on-surface-variant text-right">
                                      {i.quantity} × {formatKES(i.unitPrice)}
                                    </td>
                                    <td className="py-1 text-right font-mono-stats">
                                      {formatKES(i.lineTotal)}
                                    </td>
                                  </tr>
                                ))}
                                {t.mpesaCode && (
                                  <tr>
                                    <td colSpan={3} className="pt-2 text-xs text-on-surface-variant">
                                      M-Pesa code: {t.mpesaCode}
                                    </td>
                                  </tr>
                                )}
                                {isVoided && (
                                  <tr>
                                    <td colSpan={3} className="pt-2 text-xs text-error">
                                      Voided {t.voidedAt ? formatDateTime(t.voidedAt) : ""} — Reason:{" "}
                                      {t.voidReason}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                            <div className="mt-3 flex items-center gap-4 no-print">
                              <a
                                href={`/transactions/${t.id}/receipt`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-secondary text-xs font-label-bold hover:underline"
                              >
                                <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                                View / Print Receipt
                              </a>
                              {canVoid(t) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setVoidTarget(t);
                                  }}
                                  className="inline-flex items-center gap-1 text-error text-xs font-label-bold hover:underline"
                                >
                                  <span className="material-symbols-outlined text-[16px]">block</span>
                                  Void Transaction
                                </button>
                              )}
                              {canDelete(t) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteVoided(t);
                                  }}
                                  className="inline-flex items-center gap-1 text-error text-xs font-label-bold hover:underline"
                                >
                                  <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                                  Delete Permanently
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {voidTarget && (
        <VoidModal
          transaction={voidTarget}
          onClose={() => setVoidTarget(null)}
          onVoided={() => {
            setVoidTarget(null);
            notify(`Transaction voided — ${formatKES(voidTarget.total)}`, "info");
            load();
          }}
        />
      )}
    </>
  );
}

function VoidModal({
  transaction,
  onClose,
  onVoided,
}: {
  transaction: Transaction;
  onClose: () => void;
  onVoided: () => void;
}) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/transactions/${transaction.id}/void`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to void transaction.");
      return;
    }
    onVoided();
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-error-container/30">
            <h3 className="text-lg font-bold text-error">Void Transaction</h3>
            <button onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-4" onSubmit={handleSubmit}>
            <p className="text-sm text-on-surface-variant">
              This marks the transaction ({formatKES(transaction.total)}, {formatDateTime(transaction.date)})
              as voided. It will not be deleted and stays visible under the "Voided" filter, but is
              excluded from revenue totals and reports. This action is recorded in the Activity Log.
            </p>
            <div>
              <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                Reason (required)
              </label>
              <textarea
                required
                minLength={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Recorded wrong amount, Wrong client, Duplicate entry"
                rows={3}
                className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
              />
            </div>
            {error && <p className="text-error text-sm">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-outline-variant font-label-bold text-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-error text-white font-label-bold disabled:opacity-60"
              >
                {saving ? "Voiding…" : "Void Transaction"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: "bg-green-500/10 text-green-700",
    pending_mpesa: "bg-amber-500/10 text-amber-700",
    failed: "bg-red-500/10 text-red-700",
    cancelled: "bg-red-500/10 text-red-700",
    voided: "bg-error/10 text-error",
  };
  return (
    <span className={`px-2 py-1 rounded text-[10px] font-label-bold uppercase ${styles[status] ?? ""}`}>
      {status.replace("_", " ")}
    </span>
  );
}
