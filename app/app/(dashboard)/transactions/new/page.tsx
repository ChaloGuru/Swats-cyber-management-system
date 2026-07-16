"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/topbar";
import { formatKES } from "@/lib/format";

type Service = {
  id: string;
  name: string;
  category: string;
  pricingType: "fixed" | "per_page" | "per_hour" | "per_unit";
  price: string;
  active: boolean;
};

type CartLine = { service: Service; quantity: number };

type MpesaPhase = "idle" | "sending" | "pending" | "success" | "failed";

type ClientOption = { id: string; name: string | null; phone: string | null };
type ServiceProviderOption = { id: string; name: string; phone: string | null };

export default function NewTransactionPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "mpesa">("cash");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [clientResults, setClientResults] = useState<ClientOption[]>([]);
  const [showClientResults, setShowClientResults] = useState(false);
  const [providers, setProviders] = useState<ServiceProviderOption[]>([]);
  const [serviceProviderId, setServiceProviderId] = useState("");
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [mpesaPhase, setMpesaPhase] = useState<MpesaPhase>("idle");
  const [mpesaError, setMpesaError] = useState<string | null>(null);
  const [pendingTxId, setPendingTxId] = useState<string | null>(null);
  const [checkoutRequestId, setCheckoutRequestId] = useState<string | null>(null);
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

  const grouped = useMemo(() => {
    const filtered = services.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase())
    );
    const map = new Map<string, Service[]>();
    for (const s of filtered) {
      if (!map.has(s.category)) map.set(s.category, []);
      map.get(s.category)!.push(s);
    }
    return map;
  }, [services, search]);

  const total = cart.reduce((sum, line) => sum + Number(line.service.price) * line.quantity, 0);

  function addToCart(service: Service) {
    setCart((prev) => {
      const existing = prev.find((l) => l.service.id === service.id);
      if (existing) {
        return prev.map((l) =>
          l.service.id === service.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { service, quantity: 1 }];
    });
  }

  function setQuantity(serviceId: string, quantity: number) {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.service.id !== serviceId)
        : prev.map((l) => (l.service.id === serviceId ? { ...l, quantity } : l))
    );
  }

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
        items: cart.map((l) => ({ serviceId: l.service.id, quantity: l.quantity })),
        paymentMethod: "cash",
        clientId: selectedClientId ?? undefined,
        clientName: selectedClientId ? undefined : clientName || undefined,
        clientPhone: selectedClientId ? undefined : clientPhone || undefined,
        serviceProviderId: serviceProviderId || undefined,
      }),
    });
    setSubmitting(false);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to record transaction.");
      return;
    }
    router.push(`/transactions/${data.id}/receipt`);
  }

  async function sendStkPush() {
    setMpesaError(null);
    if (cart.length === 0) {
      setMpesaError("Add at least one service to the cart.");
      return;
    }
    if (!mpesaPhone) {
      setMpesaError("Enter the client's phone number.");
      return;
    }
    setMpesaPhase("sending");

    const txRes = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((l) => ({ serviceId: l.service.id, quantity: l.quantity })),
        paymentMethod: "mpesa",
        status: "pending_mpesa",
        clientId: selectedClientId ?? undefined,
        clientName: selectedClientId ? undefined : clientName || undefined,
        clientPhone: selectedClientId ? undefined : clientPhone || mpesaPhone,
        serviceProviderId: serviceProviderId || undefined,
      }),
    });
    const tx = await txRes.json();
    if (!txRes.ok) {
      setMpesaPhase("failed");
      setMpesaError(tx.error ?? "Failed to start transaction.");
      return;
    }
    setPendingTxId(tx.id);

    const stkRes = await fetch("/api/mpesa/stk-push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactionId: tx.id, phone: mpesaPhone, amount: total }),
    });
    const stkData = await stkRes.json();
    if (!stkRes.ok) {
      setMpesaPhase("failed");
      setMpesaError(stkData.error ?? "STK push failed. Enter the M-Pesa code manually below.");
      return;
    }
    setCheckoutRequestId(stkData.checkoutRequestId);
    setMpesaPhase("pending");
  }

  async function submitManualCode() {
    if (!pendingTxId || !manualCode) return;
    const res = await fetch(`/api/transactions/${pendingTxId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mpesaCode: manualCode }),
    });
    if (res.ok) {
      setMpesaPhase("success");
      setTimeout(() => router.push(`/transactions/${pendingTxId}/receipt`), 1200);
    } else {
      const data = await res.json();
      setMpesaError(data.error ?? "Could not confirm code.");
    }
  }

  return (
    <>
      <Topbar title="New Transaction" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop grid grid-cols-1 lg:grid-cols-3 gap-gutter max-w-7xl mx-auto">
        <div className="lg:col-span-2 space-y-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services…"
            className="w-full px-4 py-3 border border-outline-variant rounded-lg outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/10 text-body-sm"
          />
          <div className="space-y-6 max-h-[65vh] overflow-y-auto pr-1">
            {Array.from(grouped.entries()).map(([category, items]) => (
              <div key={category}>
                <h3 className="font-label-bold text-on-surface-variant uppercase tracking-wider text-xs mb-2">
                  {category}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {items.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => addToCart(s)}
                      className="text-left bg-white border border-outline-variant rounded-lg p-3 hover:border-secondary hover:shadow-sm transition-all"
                    >
                      <p className="font-body-sm text-on-surface font-semibold">{s.name}</p>
                      <p className="text-xs text-on-surface-variant font-mono-stats">
                        {formatKES(s.price)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {grouped.size === 0 && (
              <p className="text-on-surface-variant text-body-sm">No services match your search.</p>
            )}
          </div>
        </div>

        <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-6 space-y-4 h-fit sticky top-20">
          <h3 className="font-headline-md text-on-surface">Cart</h3>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {cart.length === 0 && (
              <p className="text-on-surface-variant text-body-sm">No items added yet.</p>
            )}
            {cart.map((line) => (
              <div key={line.service.id} className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-body-sm text-on-surface truncate">{line.service.name}</p>
                  <p className="text-xs text-on-surface-variant font-mono-stats">
                    {formatKES(Number(line.service.price) * line.quantity)}
                  </p>
                </div>
                <input
                  type="number"
                  min={0}
                  value={line.quantity}
                  onChange={(e) => setQuantity(line.service.id, Number(e.target.value))}
                  className="w-16 px-2 py-1 border border-outline-variant rounded text-center text-body-sm"
                />
              </div>
            ))}
          </div>

          <div className="border-t border-outline-variant pt-4 flex justify-between items-center">
            <span className="font-label-bold text-on-surface-variant uppercase text-xs">Total</span>
            <span className="font-mono-stats text-headline-md text-primary">{formatKES(total)}</span>
          </div>

          <div className="space-y-2 relative">
            <input
              value={clientName}
              onChange={(e) => editClientField("name", e.target.value)}
              onFocus={() => clientResults.length > 0 && setShowClientResults(true)}
              placeholder="Client name (optional)"
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
            />
            <input
              value={clientPhone}
              onChange={(e) => editClientField("phone", e.target.value)}
              onFocus={() => clientResults.length > 0 && setShowClientResults(true)}
              placeholder="Client phone (optional)"
              className="w-full px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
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
                    className="w-full text-left px-3 py-2 hover:bg-surface-container-low text-body-sm"
                  >
                    {c.name ?? "—"} {c.phone ? `· ${c.phone}` : ""}
                  </button>
                ))}
              </div>
            )}
          </div>

          <select
            value={serviceProviderId}
            onChange={(e) => setServiceProviderId(e.target.value)}
            className="w-full px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
          >
            <option value="">Service provider (optional)</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-lg border border-outline-variant overflow-hidden">
            <button
              onClick={() => setPaymentMethod("cash")}
              className={`flex-1 py-2 font-label-bold text-xs uppercase ${
                paymentMethod === "cash" ? "bg-primary text-white" : "bg-white text-on-surface-variant"
              }`}
            >
              Cash
            </button>
            <button
              onClick={() => setPaymentMethod("mpesa")}
              className={`flex-1 py-2 font-label-bold text-xs uppercase ${
                paymentMethod === "mpesa" ? "bg-primary text-white" : "bg-white text-on-surface-variant"
              }`}
            >
              M-Pesa
            </button>
          </div>

          {paymentMethod === "cash" && (
            <>
              {error && <p className="text-error text-body-sm">{error}</p>}
              <button
                onClick={completeTransaction}
                disabled={submitting}
                className="w-full bg-secondary text-on-secondary font-label-bold py-3 rounded-lg disabled:opacity-60"
              >
                {submitting ? "Saving…" : "Complete Transaction"}
              </button>
            </>
          )}

          {paymentMethod === "mpesa" && (
            <div className="space-y-3">
              {mpesaPhase === "idle" && (
                <>
                  <input
                    value={mpesaPhone}
                    onChange={(e) => setMpesaPhone(e.target.value)}
                    placeholder="07XXXXXXXX"
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
                  />
                  {mpesaError && <p className="text-error text-body-sm">{mpesaError}</p>}
                  <button
                    onClick={sendStkPush}
                    className="w-full bg-secondary text-on-secondary font-label-bold py-3 rounded-lg flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">smartphone</span>
                    Send STK Push
                  </button>
                </>
              )}
              {mpesaPhase === "sending" && (
                <p className="text-body-sm text-on-surface-variant flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Sending prompt…
                </p>
              )}
              {mpesaPhase === "pending" && (
                <div className="space-y-3">
                  <p className="text-body-sm text-on-surface-variant flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /> Waiting for
                    client to enter M-Pesa PIN…
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    If the prompt fails or the client pays another way, enter the M-Pesa code manually:
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="e.g. QCH7XXXXX"
                      className="flex-1 px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
                    />
                    <button
                      onClick={submitManualCode}
                      className="px-4 py-2 bg-primary text-white rounded-lg font-label-bold text-xs"
                    >
                      Confirm
                    </button>
                  </div>
                  {mpesaError && <p className="text-error text-body-sm">{mpesaError}</p>}
                </div>
              )}
              {mpesaPhase === "success" && (
                <p className="text-body-sm text-green-700 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">check_circle</span> Payment
                  confirmed. Redirecting…
                </p>
              )}
              {mpesaPhase === "failed" && (
                <div className="space-y-2">
                  <p className="text-error text-body-sm">{mpesaError}</p>
                  {pendingTxId && (
                    <div className="flex gap-2">
                      <input
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        placeholder="Enter M-Pesa code manually"
                        className="flex-1 px-3 py-2 border border-outline-variant rounded-lg text-body-sm outline-none"
                      />
                      <button
                        onClick={submitManualCode}
                        className="px-4 py-2 bg-primary text-white rounded-lg font-label-bold text-xs"
                      >
                        Confirm
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
