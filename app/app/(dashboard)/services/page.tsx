"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";
import { useToast } from "@/components/toast-context";

type Service = {
  id: string;
  name: string;
  category: string;
  pricingType: "fixed" | "per_page" | "per_hour" | "per_unit";
  price: string;
  active: boolean;
};

const PRICING_LABELS: Record<Service["pricingType"], string> = {
  fixed: "Fixed",
  per_page: "Per Page",
  per_hour: "Per Hour",
  per_unit: "Per Unit",
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const notify = useToast();

  async function load() {
    setLoading(true);
    const res = await fetch("/api/services");
    setServices(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleActive(s: Service) {
    await fetch(`/api/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !s.active }),
    });
    notify(`${s.name} ${s.active ? "deactivated" : "activated"}`);
    load();
  }

  const activeCount = services.filter((s) => s.active).length;

  return (
    <>
      <Topbar title="Services" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div />
          <button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold hover:opacity-90 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Add Service
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter">
          <div className="bg-white p-6 rounded-lg border border-outline-variant shadow-sm">
            <p className="font-label-bold text-outline uppercase tracking-wider mb-1 text-xs">
              Total Services
            </p>
            <p className="font-mono-stats text-headline-lg text-primary">{services.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-outline-variant shadow-sm">
            <p className="font-label-bold text-outline uppercase tracking-wider mb-1 text-xs">
              Active Now
            </p>
            <p className="font-mono-stats text-headline-lg text-on-tertiary-container">
              {activeCount}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-outline-variant shadow-sm">
            <p className="font-label-bold text-outline uppercase tracking-wider mb-1 text-xs">
              Paused/Inactive
            </p>
            <p className="font-mono-stats text-headline-lg text-error">
              {services.length - activeCount}
            </p>
          </div>
        </div>

        <div className="bg-white border border-outline-variant rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Service Name
                  </th>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Category
                  </th>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Pricing Type
                  </th>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Price
                  </th>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs">
                    Status
                  </th>
                  <th className="px-6 py-4 font-label-bold text-on-surface-variant uppercase tracking-wider text-xs text-right">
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
                {!loading && services.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-on-surface-variant">
                      No services yet.
                    </td>
                  </tr>
                )}
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-container-lowest transition-colors">
                    <td className="px-6 py-4 font-body-sm text-on-surface font-semibold">
                      {s.name}
                    </td>
                    <td className="px-6 py-4 font-body-sm text-outline">{s.category}</td>
                    <td className="px-6 py-4 font-body-sm text-outline">
                      {PRICING_LABELS[s.pricingType]}
                    </td>
                    <td className="px-6 py-4 font-body-sm font-mono-stats">
                      {formatKES(s.price)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-label-bold ${
                          s.active ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {s.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <button
                        onClick={() => {
                          setEditing(s);
                          setModalOpen(true);
                        }}
                        className="text-outline hover:text-secondary p-1 rounded-full hover:bg-surface-container transition-all"
                      >
                        <span className="material-symbols-outlined">edit</span>
                      </button>
                      <button
                        onClick={() => toggleActive(s)}
                        className="text-outline hover:text-error p-1 rounded-full hover:bg-surface-container transition-all"
                        title={s.active ? "Deactivate" : "Activate"}
                      >
                        <span className="material-symbols-outlined">
                          {s.active ? "toggle_on" : "toggle_off"}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <ServiceModal
          service={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            load();
          }}
        />
      )}
    </>
  );
}

function ServiceModal({
  service,
  onClose,
  onSaved,
}: {
  service: Service | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(service?.name ?? "");
  const [category, setCategory] = useState(service?.category ?? "");
  const [pricingType, setPricingType] = useState<Service["pricingType"]>(
    service?.pricingType ?? "fixed"
  );
  const [price, setPrice] = useState(service?.price ?? "");
  const [saving, setSaving] = useState(false);
  const notify = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = { name, category, pricingType, price: Number(price) };
    const priceChanged = service && Number(service.price) !== Number(price);
    if (service) {
      await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      notify(
        priceChanged
          ? `Price updated: ${name} now ${formatKES(price)}`
          : `${name} updated`
      );
    } else {
      await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      notify(`${name} added`);
    }
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-low">
            <h3 className="font-headline-md text-headline-md font-bold text-primary">
              {service ? "Edit Service" : "Add New Service"}
            </h3>
            <button onClick={onClose} className="text-outline hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <form className="p-6 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block font-label-bold text-on-surface-variant mb-2 text-xs uppercase">
                Service Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/10 focus:border-secondary outline-none text-body-sm"
                placeholder="e.g. Laminating A4"
              />
            </div>
            <div>
              <label className="block font-label-bold text-on-surface-variant mb-2 text-xs uppercase">
                Category
              </label>
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/10 focus:border-secondary outline-none text-body-sm"
                placeholder="e.g. Printing"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-label-bold text-on-surface-variant mb-2 text-xs uppercase">
                  Pricing Type
                </label>
                <select
                  value={pricingType}
                  onChange={(e) => setPricingType(e.target.value as Service["pricingType"])}
                  className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none text-body-sm"
                >
                  <option value="fixed">Fixed</option>
                  <option value="per_page">Per Page</option>
                  <option value="per_hour">Per Hour</option>
                  <option value="per_unit">Per Unit</option>
                </select>
              </div>
              <div>
                <label className="block font-label-bold text-on-surface-variant mb-2 text-xs uppercase">
                  Price (KES)
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-4 py-2 border border-outline-variant rounded-lg outline-none text-body-sm"
                />
              </div>
            </div>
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
                className="px-4 py-2 rounded-lg bg-primary text-white font-label-bold disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save Service"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
