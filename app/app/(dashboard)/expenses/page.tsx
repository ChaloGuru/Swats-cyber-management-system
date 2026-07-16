"use client";

import { useEffect, useMemo, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";
import { useToast } from "@/components/toast-context";

type Expense = {
  id: string;
  category: string;
  amount: string;
  description: string | null;
  date: string;
  receiptUrl: string | null;
};

const CATEGORIES = ["Rent", "Electricity", "Internet", "Stock Purchase", "Wages", "Repairs", "Other"];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/expenses");
    setExpenses(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const monthTotal = useMemo(() => {
    const now = new Date();
    return expenses
      .filter((e) => {
        const d = new Date(e.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }, [expenses]);

  return (
    <>
      <Topbar title="Expenses" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="bg-white p-4 rounded-lg border border-outline-variant shadow-sm">
            <p className="font-label-bold text-outline uppercase tracking-wider text-xs mb-1">
              This Month
            </p>
            <p className="font-mono-stats text-headline-md text-primary">{formatKES(monthTotal)}</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Add Expense
          </button>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Date
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Category
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Description
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && expenses.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                      No expenses recorded yet.
                    </td>
                  </tr>
                )}
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="px-6 py-4 text-body-sm text-on-surface">
                      {new Date(e.date).toLocaleDateString("en-KE")}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-surface-container-high rounded text-[10px] font-label-bold uppercase">
                        {e.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                      {e.description ?? "—"}
                    </td>
                    <td className="px-6 py-4 font-mono-stats text-right">{formatKES(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <AddExpenseModal onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); load(); }} />
      )}
    </>
  );
}

function AddExpenseModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, amount: Number(amount), description, date }),
    });
    setSaving(false);
    notify(`Expense recorded: ${category} — ${formatKES(amount)}`);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md font-bold text-primary">Add Expense</h3>
            <button onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-4" onSubmit={handleSubmit}>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="Amount (KES)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            />
            <textarea
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
              rows={3}
            />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-outline-variant font-label-bold text-on-surface-variant">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-white font-label-bold disabled:opacity-60">{saving ? "Saving…" : "Save Expense"}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
