"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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

type CartLine = { service: Service; quantity: number; unitPrice: number };

type ClientOption = { id: string; name: string | null; phone: string | null };
type ServiceProviderOption = { id: string; name: string; phone: string | null };

const PRICING_SUFFIX: Record<Service["pricingType"], string> = {
  fixed: "",
  per_page: " / page",
  per_hour: " / hr",
  per_unit: " / unit",
};

export default function NewTransactionPage() {
  const router = useRouter();
  const notify = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [serviceQuery, setServiceQuery] = useState("");
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "mpesa">("cash");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientResults, setClientResults] = useState<ClientOption[]>([]);
  const [showClientResults, setShowClientResults] = useState(false);
  const [providers, setProviders] = useState<ServiceProviderOption[]>([]);
  const [providerQuery, setProviderQuery] = useState("");
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [showProviderResults, setShowProviderResults] = useState(false);
  const [mpesaCode, setMpesaCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((all: Service[]) => setServices(all.filter((s) => s.active)));
    fetch("/api/service-providers")
      .then((r) => r.json())
      .then((all: ServiceProviderOption[]) => setProviders(all));
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setComboboxOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const query = clientName || clientPhone;
    if (!query || selectedClientId) {
      setClientResults([]);
      return;
    }
    const handle = setTimeout(() => {
      fetch(`/api/clients?search=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((results: ClientOption[]) => {
          setClientResults(results);
          setShowClientResults(true);
        });
    }, 250);
    return () => clearTimeout(handle);
  }, [clientName, clientPhone, selectedClientId]);

  function pickClient(c: ClientOption) {
    setSelectedClientId(c.id);
    setClientName(c.name ?? "");
    setClientPhone(c.phone ?? "");
    setShowClientResults(false);
  }

  function editClientField(field: "name" | "phone", value: string) {
    setSelectedClientId(null);
    if (field === "name") setClientName(value);
    else setClientPhone(value);
  }

  function pickProvider(p: ServiceProviderOption) {
    setSelectedProviderId(p.id);
    setProviderQuery(p.name);
    setShowProviderResults(false);
  }

  function editProviderQuery(value: string) {
    setSelectedProviderId(null);
    setProviderQuery(value);
    setShowProviderResults(true);
  }

  const filteredProviders = useMemo(() => {
    if (!providerQuery.trim()) return providers;
    return providers.filter((p) => p.name.toLowerCase().includes(providerQuery.toLowerCase()));
  }, [providers, providerQuery]);

  const groupedServices = useMemo(() => {
    const filtered = services.filter((s) =>
      s.name.toLowerCase().includes(serviceQuery.toLowerCase())
    );
    const map = new Map<string, Service[]>();
    for (const s of filtered) {
      if (!map.has(s.category)) map.set(s.category, []);
      map.get(s.category)!.push(s);
    }
    return map;
  }, [services, serviceQuery]);

  const total = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  function addToCart(service: Service) {
    setCart((prev) => {
      const existing = prev.find((l) => l.service.id === service.id);
      if (existing) {
        return prev.map((l) =>
          l.service.id === service.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { service, quantity: 1, unitPrice: Number(service.price) }];
    });
    setServiceQuery("");
    setComboboxOpen(false);
  }

  // Only ever removes a line via the explicit "x" button below -- typing in
  // the quantity field (e.g. selecting-all to retype) can transiently pass
  // through 0/NaN, and previously that silently deleted the whole cart row.
  function setQuantity(serviceId: string, quantity: number) {
    setCart((prev) =>
      prev.map((l) =>
        l.service.id === serviceId
          ? { ...l, quantity: Number.isFinite(quantity) ? Math.max(0, quantity) : 0 }
          : l
      )
    );
  }

  function removeFromCart(serviceId: string) {
    setCart((prev) => prev.filter((l) => l.service.id !== serviceId));
  }

  function normalizeQuantityOnBlur(serviceId: string, quantity: number) {
    if (!quantity || quantity < 1) {
      setCart((prev) =>
        prev.map((l) => (l.service.id === serviceId ? { ...l, quantity: 1 } : l))
      );
    }
  }

  function setUnitPrice(serviceId: string, unitPrice: number) {
    setCart((prev) =>
      prev.map((l) => (l.service.id === serviceId ? { ...l, unitPrice: Math.max(0, unitPrice) } : l))
    );
  }

  function buildItemsPayload() {
    return cart.map((l) => ({
      serviceId: l.service.id,
      quantity: l.quantity,
      unitPrice: l.unitPrice !== Number(l.service.price) ? l.unitPrice : undefined,
    }));
  }

  // No external payment API is called here -- M-Pesa payments are confirmed
  // by the admin after collecting payment via any means (send money, till,
  // paybill). The code field is optional, purely for record-keeping.
  async function completeTransaction() {
    setError(null);
    if (cart.length === 0) {
      setError("Add at least one service to the cart.");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: buildItemsPayload(),
        paymentMethod,
        mpesaCode: paymentMethod === "mpesa" ? mpesaCode || undefined : undefined,
        clientId: selectedClientId ?? undefined,
        clientName: selectedClientId ? undefined : clientName || undefined,
        clientPhone: selectedClientId ? undefined : clientPhone || undefined,
        serviceProviderId: selectedProviderId ?? undefined,
        serviceProviderName: selectedProviderId ? undefined : providerQuery.trim() || undefined,
      }),
    });
    setSubmitting(false);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to record transaction.");
      return;
    }
    notify(`Transaction recorded — ${formatKES(total)} (${paymentMethod === "cash" ? "cash" : "M-Pesa"})`);
    router.push(`/transactions/${data.id}/receipt`);
  }

  return (
    <>
      <Topbar title="New Transaction" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop grid grid-cols-1 lg:grid-cols-3 gap-gutter max-w-7xl mx-auto">
        <div className="lg:col-span-2 space-y-4">
          <div className="relative" ref={comboboxRef}>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                search
              </span>
              <input
                value={serviceQuery}
                onChange={(e) => {
                  setServiceQuery(e.target.value);
                  setComboboxOpen(true);
                }}
                onFocus={() => setComboboxOpen(true)}
                placeholder="Search and select a service or product…"
                className="w-full pl-10 pr-4 py-3 border border-outline-variant rounded-lg outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/10 text-sm"
                role="combobox"
                aria-expanded={comboboxOpen}
                aria-controls="service-combobox-list"
              />
            </div>

            {comboboxOpen && (
              <div
                id="service-combobox-list"
                className="absolute z-20 top-full mt-1 w-full max-h-80 overflow-y-auto bg-white border border-outline-variant rounded-lg shadow-lg"
              >
                {groupedServices.size === 0 && (
                  <p className="px-4 py-3 text-sm text-on-surface-variant">No services match.</p>
                )}
                {Array.from(groupedServices.entries()).map(([category, items]) => (
                  <div key={category}>
                    <p className="px-4 pt-2 pb-1 text-xs font-label-bold uppercase tracking-wider text-on-surface-variant bg-surface-container-low sticky top-0">
                      {category}
                    </p>
                    {items.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => addToCart(s)}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2 text-left hover:bg-surface-container-low transition-colors"
                      >
                        <span className="text-sm text-on-surface">{s.name}</span>
                        <span className="text-xs text-on-surface-variant font-mono-stats shrink-0">
                          {formatKES(s.price)}
                          {PRICING_SUFFIX[s.pricingType]}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-outline-variant rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-2 text-xs font-label-bold uppercase text-on-surface-variant">
                      Item
                    </th>
                    <th className="px-4 py-2 text-xs font-label-bold uppercase text-on-surface-variant text-right">
                      Qty
                    </th>
                    <th className="px-4 py-2 text-xs font-label-bold uppercase text-on-surface-variant text-right">
                      Unit Price
                    </th>
                    <th className="px-4 py-2 text-xs font-label-bold uppercase text-on-surface-variant text-right">
                      Amount
                    </th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {cart.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-sm text-on-surface-variant">
                        No items added yet — search above to add a service or product.
                      </td>
                    </tr>
                  )}
                  {cart.map((line) => (
                    <tr key={line.service.id}>
                      <td className="px-4 py-2 text-sm text-on-surface">{line.service.name}</td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          value={line.quantity}
                          onChange={(e) => setQuantity(line.service.id, e.target.valueAsNumber)}
                          onBlur={(e) => normalizeQuantityOnBlur(line.service.id, e.target.valueAsNumber)}
                          onFocus={(e) => e.target.select()}
                          className="w-16 px-2 py-1 border border-outline-variant rounded text-center text-sm"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.unitPrice}
                          onChange={(e) => setUnitPrice(line.service.id, Number(e.target.value))}
                          title="Editable for negotiated pricing on this transaction only"
                          className="w-24 px-2 py-1 border border-outline-variant rounded text-right text-sm font-mono-stats"
                        />
                      </td>
                      <td className="px-4 py-2 text-right text-sm font-mono-stats">
                        {formatKES(line.unitPrice * line.quantity)}
                      </td>
                      <td className="px-2">
                        <button
                          type="button"
                          onClick={() => removeFromCart(line.service.id)}
                          className="text-outline hover:text-error"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-6 space-y-4 h-fit lg:sticky lg:top-20">
          <h3 className="text-lg font-semibold text-on-surface">Checkout</h3>

          <div className="border-t border-outline-variant pt-4 flex justify-between items-center">
            <span className="text-xs font-label-bold text-on-surface-variant uppercase">Total</span>
            <span className="font-mono-stats text-xl text-primary">{formatKES(total)}</span>
          </div>

          <div className="space-y-2 relative">
            <input
              value={clientName}
              onChange={(e) => editClientField("name", e.target.value)}
              onFocus={() => clientResults.length > 0 && setShowClientResults(true)}
              placeholder="Client name (optional)"
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
            />
            <input
              value={clientPhone}
              onChange={(e) => editClientField("phone", e.target.value)}
              onFocus={() => clientResults.length > 0 && setShowClientResults(true)}
              placeholder="Client phone (optional)"
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
            />
            {selectedClientId && (
              <p className="text-xs text-secondary flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Existing client selected
              </p>
            )}
            {showClientResults && clientResults.length > 0 && (
              <div className="absolute z-10 top-full mt-1 w-full bg-white border border-outline-variant rounded-lg shadow-lg overflow-hidden">
                {clientResults.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickClient(c)}
                    className="w-full text-left px-3 py-2 hover:bg-surface-container-low text-sm"
                  >
                    {c.name ?? "—"} {c.phone ? `· ${c.phone}` : ""}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
              Service Provider
            </label>
            <input
              value={providerQuery}
              onChange={(e) => editProviderQuery(e.target.value)}
              onFocus={() => setShowProviderResults(true)}
              onBlur={() => setTimeout(() => setShowProviderResults(false), 150)}
              placeholder="Pick existing or type a new name (optional)"
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none bg-white"
            />
            {selectedProviderId && (
              <p className="text-xs text-secondary flex items-center gap-1 mt-1">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                Existing provider selected
              </p>
            )}
            {!selectedProviderId && providerQuery.trim() && (
              <p className="text-xs text-on-surface-variant mt-1">
                Will be added as a new service provider
              </p>
            )}
            {showProviderResults && filteredProviders.length > 0 && (
              <div className="absolute z-10 top-full mt-1 w-full bg-white border border-outline-variant rounded-lg shadow-lg overflow-hidden max-h-48 overflow-y-auto">
                {filteredProviders.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pickProvider(p)}
                    className="w-full text-left px-3 py-2 hover:bg-surface-container-low text-sm"
                  >
                    {p.name} {p.phone ? `· ${p.phone}` : ""}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "cash" | "mpesa")}
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none bg-white"
            >
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
            </select>
          </div>

          {paymentMethod === "mpesa" && (
            <div>
              <label className="block text-xs font-label-bold text-on-surface-variant uppercase mb-1">
                M-Pesa Code (optional)
              </label>
              <input
                value={mpesaCode}
                onChange={(e) => setMpesaCode(e.target.value)}
                placeholder="e.g. QCH7XXXXX"
                className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm outline-none"
              />
              <p className="text-xs text-on-surface-variant mt-1">
                Record the confirmation code if you have it — not required to complete the sale.
              </p>
            </div>
          )}

          {error && <p className="text-error text-sm">{error}</p>}
          <button
            onClick={completeTransaction}
            disabled={submitting}
            className="w-full bg-secondary text-on-secondary font-label-bold py-3 rounded-lg disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {paymentMethod === "mpesa" && (
              <span className="material-symbols-outlined text-[18px]">smartphone</span>
            )}
            {submitting ? "Saving…" : paymentMethod === "mpesa" ? "Confirm Paid" : "Complete Transaction"}
          </button>
        </div>
      </div>
    </>
  );
}
