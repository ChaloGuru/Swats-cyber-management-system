"use client";

import { use, useEffect, useState } from "react";
import { Topbar } from "@/components/topbar";
import { formatKES, formatDateTime } from "@/lib/format";
import { downloadReceiptPdf } from "@/lib/export";

type ReceiptItem = {
  id: string;
  serviceName: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
};

type Receipt = {
  id: string;
  date: string;
  adminName: string;
  clientName: string | null;
  clientPhone: string | null;
  serviceProviderName: string | null;
  paymentMethod: "cash" | "mpesa";
  mpesaCode: string | null;
  subtotal: string;
  total: string;
  status: string;
  items: ReceiptItem[];
};

export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/transactions/${id}`).then(async (res) => {
      if (!res.ok) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setReceipt(await res.json());
      setLoading(false);
    });
    fetch("/api/branding")
      .then((r) => r.json())
      .then((data) => setLogoUrl(data.companyLogoUrl))
      .catch(() => {});
  }, [id]);

  return (
    <>
      <Topbar title="Receipt" />
      <div className="h-16" />
      <div className="p-4 md:p-margin-desktop max-w-xl mx-auto space-y-4">
        {loading && <p className="text-on-surface-variant">Loading…</p>}
        {notFound && <p className="text-error">Receipt not found.</p>}

        {receipt && (
          <>
            <div className="flex justify-end gap-2 no-print">
              <button
                onClick={() =>
                  downloadReceiptPdf({
                    filename: `receipt-${receipt.id.slice(0, 8)}.pdf`,
                    logoUrl,
                    receiptNumber: receipt.id.slice(0, 8).toUpperCase(),
                    dateTimeLabel: formatDateTime(receipt.date),
                    adminName: receipt.adminName,
                    serviceProviderName: receipt.serviceProviderName,
                    clientLabel: receipt.clientName
                      ? `${receipt.clientName}${receipt.clientPhone ? " · " + receipt.clientPhone : ""}`
                      : receipt.clientPhone,
                    items: receipt.items.map((i) => ({
                      serviceName: i.serviceName,
                      quantity: i.quantity,
                      amountLabel: formatKES(i.lineTotal),
                    })),
                    totalLabel: formatKES(receipt.total),
                    paymentMethod: receipt.paymentMethod,
                    mpesaCode: receipt.mpesaCode,
                    status: receipt.status,
                  })
                }
                className="px-4 py-2 border border-outline-variant rounded-lg font-label-bold text-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Download PDF
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-secondary text-on-secondary rounded-lg font-label-bold text-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                Print Receipt
              </button>
            </div>

            <div className="bg-white border border-outline-variant rounded-xl shadow-sm p-8 space-y-6">
              <div className="text-center space-y-1 border-b border-dashed border-outline-variant pb-4">
                {logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="" className="w-14 h-14 object-contain mx-auto mb-1" />
                )}
                <h1 className="font-headline-md text-headline-md text-primary font-bold">
                  Swats Cyber Services
                </h1>
                <p className="text-xs text-on-surface-variant">Mtwapa, Kenya</p>
                <p className="text-xs text-on-surface-variant">{formatDateTime(receipt.date)}</p>
              </div>

              <div className="text-body-sm space-y-1">
                <p>
                  <span className="text-on-surface-variant">Receipt #:</span> {receipt.id.slice(0, 8).toUpperCase()}
                </p>
                <p>
                  <span className="text-on-surface-variant">Served by:</span> {receipt.adminName}
                </p>
                {receipt.serviceProviderName && (
                  <p>
                    <span className="text-on-surface-variant">Service provider:</span>{" "}
                    {receipt.serviceProviderName}
                  </p>
                )}
                {(receipt.clientName || receipt.clientPhone) && (
                  <p>
                    <span className="text-on-surface-variant">Client:</span> {receipt.clientName}
                    {receipt.clientPhone ? ` · ${receipt.clientPhone}` : ""}
                  </p>
                )}
              </div>

              <table className="w-full text-body-sm">
                <thead>
                  <tr className="border-b border-outline-variant">
                    <th className="text-left py-2 font-label-bold text-xs uppercase text-on-surface-variant">
                      Item
                    </th>
                    <th className="text-right py-2 font-label-bold text-xs uppercase text-on-surface-variant">
                      Qty
                    </th>
                    <th className="text-right py-2 font-label-bold text-xs uppercase text-on-surface-variant">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {receipt.items.map((i) => (
                    <tr key={i.id}>
                      <td className="py-2">{i.serviceName}</td>
                      <td className="py-2 text-right">{i.quantity}</td>
                      <td className="py-2 text-right font-mono-stats">{formatKES(i.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-dashed border-outline-variant pt-4 space-y-1">
                <div className="flex justify-between font-mono-stats text-headline-md text-primary">
                  <span className="font-label-bold text-body-lg text-on-surface">Total</span>
                  <span>{formatKES(receipt.total)}</span>
                </div>
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>Payment method</span>
                  <span className="uppercase">{receipt.paymentMethod}</span>
                </div>
                {receipt.mpesaCode && (
                  <div className="flex justify-between text-xs text-on-surface-variant">
                    <span>M-Pesa code</span>
                    <span>{receipt.mpesaCode}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>Status</span>
                  <span className="uppercase">{receipt.status.replace("_", " ")}</span>
                </div>
              </div>

              <p className="text-center text-xs text-on-surface-variant pt-4 border-t border-dashed border-outline-variant">
                Thank you for choosing Swats Cyber Services!
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
