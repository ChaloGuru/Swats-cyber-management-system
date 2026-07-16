"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";
import { useToast } from "@/components/toast-context";

type Item = {
  id: string;
  name: string;
  category: "consumable" | "asset" | "resale";
  unit: string;
  quantityInStock: string;
  reorderLevel: string;
  unitCost: string;
  supplier: string | null;
  active: boolean;
};

export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState<{ item: Item; type: "in" | "out" } | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/inventory");
    setItems(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <Topbar title="Inventory" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-4 max-w-7xl mx-auto">
        <div className="flex justify-end">
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Add Item
          </button>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Item
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Category
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    In Stock
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    Reorder Level
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    Unit Cost
                  </th>
                  <th className="px-6 py-3 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                      Loading…
                    </td>
                  </tr>
                )}
                {!loading && items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                      No inventory items yet.
                    </td>
                  </tr>
                )}
                {items.map((item) => {
                  const low = Number(item.quantityInStock) <= Number(item.reorderLevel);
                  return (
                    <tr key={item.id} className="hover:bg-surface-container-lowest transition-colors">
                      <td className="px-6 py-4 font-body-sm text-on-surface font-semibold">
                        {item.name}
                        {low && (
                          <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-label-bold bg-red-100 text-red-700">
                            LOW STOCK
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-body-sm text-outline capitalize">{item.category}</td>
                      <td
                        className={`px-6 py-4 font-mono-stats text-right ${
                          low ? "text-error font-bold" : ""
                        }`}
                      >
                        {item.quantityInStock} {item.unit}
                      </td>
                      <td className="px-6 py-4 font-mono-stats text-right text-outline">
                        {item.reorderLevel} {item.unit}
                      </td>
                      <td className="px-6 py-4 font-mono-stats text-right">
                        {formatKES(item.unitCost)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-1">
                        <button
                          onClick={() => setMoveTarget({ item, type: "in" })}
                          className="px-2 py-1 rounded text-xs font-label-bold bg-green-100 text-green-700"
                        >
                          Stock In
                        </button>
                        <button
                          onClick={() => setMoveTarget({ item, type: "out" })}
                          className="px-2 py-1 rounded text-xs font-label-bold bg-amber-100 text-amber-700"
                        >
                          Stock Out
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {addOpen && (
        <AddItemModal onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
      )}
      {moveTarget && (
        <MoveModal
          item={moveTarget.item}
          type={moveTarget.type}
          onClose={() => setMoveTarget(null)}
          onSaved={() => {
            setMoveTarget(null);
            load();
          }}
        />
      )}
    </>
  );
}

function AddItemModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Item["category"]>("consumable");
  const [unit, setUnit] = useState("");
  const [quantityInStock, setQuantityInStock] = useState("0");
  const [reorderLevel, setReorderLevel] = useState("0");
  const [unitCost, setUnitCost] = useState("0");
  const [supplier, setSupplier] = useState("");
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        unit,
        quantityInStock: Number(quantityInStock),
        reorderLevel: Number(reorderLevel),
        unitCost: Number(unitCost),
        supplier: supplier || undefined,
      }),
    });
    setSaving(false);
    notify(`${name} added to inventory`);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md font-bold text-primary">Add Inventory Item</h3>
            <button onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-4" onSubmit={handleSubmit}>
            <input required placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            <div className="grid grid-cols-2 gap-4">
              <select value={category} onChange={(e) => setCategory(e.target.value as Item["category"])} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none">
                <option value="consumable">Consumable</option>
                <option value="asset">Asset</option>
                <option value="resale">Resale</option>
              </select>
              <input required placeholder="Unit (e.g. reams)" value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <input type="number" min="0" placeholder="Qty" value={quantityInStock} onChange={(e) => setQuantityInStock(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
              <input type="number" min="0" placeholder="Reorder at" value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
              <input type="number" min="0" placeholder="Unit cost" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            </div>
            <input placeholder="Supplier (optional)" value={supplier} onChange={(e) => setSupplier(e.target.value)} className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none" />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-outline-variant font-label-bold text-on-surface-variant">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-white font-label-bold disabled:opacity-60">{saving ? "Saving…" : "Save Item"}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function MoveModal({
  item,
  type,
  onClose,
  onSaved,
}: {
  item: Item;
  type: "in" | "out";
  onClose: () => void;
  onSaved: () => void;
}) {
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/inventory/${item.id}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, quantity: Number(quantity), reason: reason || undefined }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to record stock movement.");
      return;
    }
    notify(`${type === "in" ? "Stock in" : "Stock out"}: ${quantity} ${item.unit} of ${item.name}`);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-md rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md font-bold text-primary">
              {type === "in" ? "Stock In" : "Stock Out"}: {item.name}
            </h3>
            <button onClick={onClose}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-4" onSubmit={handleSubmit}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder={`Quantity (${item.unit})`}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            />
            <input
              placeholder="Reason (e.g. restock, used for printing job)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            />
            {error && <p className="text-error text-body-sm">{error}</p>}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-outline-variant font-label-bold text-on-surface-variant">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-white font-label-bold disabled:opacity-60">{saving ? "Saving…" : "Confirm"}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
