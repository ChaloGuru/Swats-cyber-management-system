"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES, formatDateTime } from "@/lib/format";

type TxItem = {
  id: string;
  serviceName: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
};

type Transaction = {
  id: string;
  date: string;
  paymentMethod: "cash" | "mpesa";
  mpesaCode: string | null;
  total: string;
  status: string;
  items: TxItem[];
};

export default function TransactionHistoryPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentFilter, setPaymentFilter] = useState<"all" | "cash" | "mpesa">("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (paymentFilter !== "all") params.set("paymentMethod", paymentFilter);
    const res = await fetch(`/api/transactions?${params.toString()}`);
    setTransactions(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentFilter]);

  return (
    <>
      <Topbar title="Transaction History" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 no-print">
          {(["all", "cash", "mpesa"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setPaymentFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-label-bold uppercase border ${
                paymentFilter === f
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-on-surface-variant border-outline-variant"
              }`}
            >
              {f}
            </button>
          ))}
          <button
            onClick={() => window.print()}
            className="ml-auto px-3 py-1.5 rounded-lg text-xs font-label-bold uppercase border border-outline-variant flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            Print
          </button>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Date/Time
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
                  <th className="px-6 py-3 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-on-surface-variant">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-on-surface-variant">
                      No transactions found.
                    </td>
                  </tr>
                )}
                {transactions.map((t) => (
                  <>
                    <tr
                      key={t.id}
                      className="hover:bg-surface-container-lowest transition-colors cursor-pointer"
                      onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                    >
                      <td className="px-6 py-4 text-body-sm text-on-surface whitespace-nowrap">
                        {formatDateTime(t.date)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-surface-container-high rounded text-[10px] font-label-bold uppercase">
                          {t.paymentMethod}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono-stats text-right">{formatKES(t.total)}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant">
                        <span className="material-symbols-outlined text-[18px]">
                          {expanded === t.id ? "expand_less" : "expand_more"}
                        </span>
                      </td>
                    </tr>
                    {expanded === t.id && (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 bg-surface-container-low">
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
                            </tbody>
                          </table>
                          <a
                            href={`/transactions/${t.id}/receipt`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-3 inline-flex items-center gap-1 text-secondary text-xs font-label-bold hover:underline"
                          >
                            <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                            View / Print Receipt
                          </a>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: "bg-green-500/10 text-green-700",
    pending_mpesa: "bg-amber-500/10 text-amber-700",
    failed: "bg-red-500/10 text-red-700",
    cancelled: "bg-red-500/10 text-red-700",
  };
  return (
    <span className={`px-2 py-1 rounded text-[10px] font-label-bold uppercase ${styles[status] ?? ""}`}>
      {status.replace("_", " ")}
    </span>
  );
}
