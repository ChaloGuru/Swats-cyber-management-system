"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";
import { downloadCsv } from "@/lib/export";

type Summary = {
  income: number;
  cash: number;
  mpesa: number;
  transactionCount: number;
  expenses: number;
  netProfit: number;
  byAdmin: { adminId: string; adminName: string; total: string; count: number }[];
};

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function SystemReportsPage() {
  const [from, setFrom] = useState(isoDate(new Date(new Date().setDate(1))));
  const [to, setTo] = useState(isoDate(new Date()));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/reports/summary?from=${from}&to=${to}`);
    setSummary(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Topbar title="System-Wide Reports" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end gap-3 no-print">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-2 border border-outline-variant rounded-lg text-body-sm" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-2 border border-outline-variant rounded-lg text-body-sm" />
          <button onClick={load} className="px-4 py-2 bg-primary text-white rounded-lg font-label-bold text-sm">Apply</button>
          {summary && (
            <button
              onClick={() =>
                downloadCsv(
                  `swats-admin-breakdown-${from}-to-${to}.csv`,
                  ["Admin", "Transactions", "Total (KES)"],
                  summary.byAdmin.map((a) => [a.adminName, a.count, a.total])
                )
              }
              className="ml-auto px-3 py-2 border border-outline-variant rounded-lg text-xs font-label-bold"
            >
              Export CSV
            </button>
          )}
        </div>

        {loading && <p className="text-on-surface-variant">Loading…</p>}

        {summary && !loading && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
              <SummaryCard label="Total Income" value={formatKES(summary.income)} />
              <SummaryCard label="Cash / M-Pesa" value={`${formatKES(summary.cash)} / ${formatKES(summary.mpesa)}`} />
              <SummaryCard label="Total Expenses" value={formatKES(summary.expenses)} />
              <SummaryCard label="Net Profit" value={formatKES(summary.netProfit)} accent={summary.netProfit >= 0 ? "text-green-700" : "text-error"} />
            </div>

            <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant">
                <h3 className="font-headline-md text-on-surface">Per-Admin Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline-variant">
                  <tr>
                    <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs">Admin</th>
                    <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs text-right">Transactions</th>
                    <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase text-xs text-right">Total Processed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {summary.byAdmin.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-on-surface-variant">
                        No transactions in this period.
                      </td>
                    </tr>
                  )}
                  {summary.byAdmin.map((a) => (
                    <tr key={a.adminId}>
                      <td className="px-6 py-3 text-body-sm">{a.adminName}</td>
                      <td className="px-6 py-3 text-right font-mono-stats">{a.count}</td>
                      <td className="px-6 py-3 text-right font-mono-stats">{formatKES(a.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function SummaryCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
      <p className="text-on-surface-variant font-label-bold uppercase tracking-wider mb-1 text-xs">{label}</p>
      <p className={`font-mono-stats text-headline-md text-on-surface ${accent ?? ""}`}>{value}</p>
    </div>
  );
}
