import { db } from "@/db";
import { transactions, inventoryItems } from "@/db/schema";
import { and, gte, lt, desc, eq, sql } from "drizzle-orm";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

export default async function DashboardPage() {
  const from = startOfToday();
  const to = endOfToday();

  const todayTx = await db
    .select({
      total: sql<string>`coalesce(sum(${transactions.total}), 0)`,
      cash: sql<string>`coalesce(sum(${transactions.total}) filter (where ${transactions.paymentMethod} = 'cash'), 0)`,
      mpesa: sql<string>`coalesce(sum(${transactions.total}) filter (where ${transactions.paymentMethod} = 'mpesa'), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(transactions)
    .where(
      and(
        gte(transactions.date, from),
        lt(transactions.date, to),
        eq(transactions.status, "completed")
      )
    );

  const stats = todayTx[0] ?? { total: "0", cash: "0", mpesa: "0", count: 0 };

  const recent = await db
    .select({
      id: transactions.id,
      date: transactions.date,
      paymentMethod: transactions.paymentMethod,
      total: transactions.total,
      status: transactions.status,
    })
    .from(transactions)
    .orderBy(desc(transactions.date))
    .limit(10);

  const lowStock = await db
    .select()
    .from(inventoryItems)
    .where(
      and(
        eq(inventoryItems.active, true),
        sql`${inventoryItems.quantityInStock} <= ${inventoryItems.reorderLevel}`
      )
    );

  return (
    <>
      <Topbar title="Dashboard" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-6 max-w-7xl mx-auto">
        {lowStock.length > 0 && (
          <div className="bg-error-container text-on-error-container px-4 py-3 rounded-xl border border-error/20 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-error">warning</span>
              <div>
                <p className="font-label-bold">Low Stock Inventory Alert</p>
                <p className="text-body-sm opacity-80">
                  {lowStock.length} item(s) below reorder threshold:{" "}
                  {lowStock.map((i) => i.name).join(", ")}
                </p>
              </div>
            </div>
            <a
              href="/inventory"
              className="px-3 py-1 bg-on-error-container/10 hover:bg-on-error-container/20 rounded-lg text-xs font-label-bold transition-colors"
            >
              Manage Stock
            </a>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          <StatCard icon="payments" label="Total Income" value={formatKES(stats.total)} />
          <StatCard icon="money" label="Cash Total" value={formatKES(stats.cash)} />
          <StatCard icon="smartphone" label="M-Pesa Total" value={formatKES(stats.mpesa)} />
          <StatCard icon="receipt_long" label="Total Tx" value={String(stats.count)} />
        </div>

        <div className="bg-white rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-outline-variant flex justify-between items-center">
            <h3 className="font-headline-md text-on-surface">Recent Transactions</h3>
            <a className="text-secondary font-label-bold hover:underline" href="/transactions">
              View All
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-right">
                    Amount
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                      No transactions yet today.
                    </td>
                  </tr>
                )}
                {recent.map((t) => (
                  <tr key={t.id} className="hover:bg-surface-container-low transition-colors">
                    <td className="px-6 py-4 text-body-sm text-on-surface">
                      {new Date(t.date).toLocaleTimeString("en-KE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
      <div className="flex justify-between items-start mb-4">
        <span className="p-2 bg-surface-container-high rounded-lg text-primary">
          <span className="material-symbols-outlined">{icon}</span>
        </span>
      </div>
      <p className="text-on-surface-variant font-label-bold uppercase tracking-wider mb-1 text-xs">
        {label}
      </p>
      <p className="font-mono-stats text-headline-lg text-on-surface">{value}</p>
    </div>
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
    <span
      className={`px-2 py-1 rounded text-[10px] font-label-bold uppercase ${styles[status] ?? ""}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
