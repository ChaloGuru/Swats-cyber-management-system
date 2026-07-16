import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadPdf(params: {
  title: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  logoUrl?: string | null;
  dateRangeLabel?: string;
}) {
  const { title, filename, headers, rows, logoUrl, dateRangeLabel } = params;
  const doc = new jsPDF();
  let cursorY = 16;
  let textX = 14;

  if (logoUrl) {
    try {
      const format = logoUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(logoUrl, format, 14, 10, 16, 16);
      textX = 34;
    } catch {
      // Malformed/unsupported image data -- skip the logo rather than fail the export.
    }
  }

  doc.setFontSize(16);
  doc.text(title, textX, cursorY);
  cursorY += 6;
  if (dateRangeLabel) {
    doc.setFontSize(10);
    doc.text(dateRangeLabel, textX, cursorY);
    cursorY += 5;
  }
  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleString("en-KE")}`, textX, cursorY);
  cursorY = Math.max(cursorY + 6, 28);

  autoTable(doc, {
    head: [headers],
    body: rows.map((r) => r.map(String)),
    startY: cursorY,
    headStyles: { fillColor: [0, 30, 64] },
  });
  doc.save(filename);
}

export function downloadReceiptPdf(params: {
  filename: string;
  logoUrl?: string | null;
  receiptNumber: string;
  dateTimeLabel: string;
  adminName: string;
  serviceProviderName?: string | null;
  clientLabel?: string | null;
  items: { serviceName: string; quantity: string; amountLabel: string }[];
  totalLabel: string;
  paymentMethod: string;
  mpesaCode?: string | null;
  status: string;
}) {
  const {
    filename,
    logoUrl,
    receiptNumber,
    dateTimeLabel,
    adminName,
    serviceProviderName,
    clientLabel,
    items,
    totalLabel,
    paymentMethod,
    mpesaCode,
    status,
  } = params;

  const doc = new jsPDF({ unit: "mm", format: [80, 150 + items.length * 6] });
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;
  let y = 10;

  if (logoUrl) {
    try {
      const format = logoUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(logoUrl, format, centerX - 8, y, 16, 16);
      y += 19;
    } catch {
      // Skip logo on malformed/unsupported image data.
    }
  }

  doc.setFontSize(12);
  doc.text("Swats Cyber Services", centerX, y, { align: "center" });
  y += 5;
  doc.setFontSize(8);
  doc.text("Mtwapa, Kenya", centerX, y, { align: "center" });
  y += 4;
  doc.text(dateTimeLabel, centerX, y, { align: "center" });
  y += 6;

  doc.setDrawColor(200);
  doc.line(5, y, pageWidth - 5, y);
  y += 5;

  doc.setFontSize(8);
  const infoLines = [
    `Receipt #: ${receiptNumber}`,
    `Served by: ${adminName}`,
    ...(serviceProviderName ? [`Service provider: ${serviceProviderName}`] : []),
    ...(clientLabel ? [`Client: ${clientLabel}`] : []),
  ];
  for (const line of infoLines) {
    doc.text(line, 5, y);
    y += 4;
  }
  y += 2;

  doc.line(5, y, pageWidth - 5, y);
  y += 5;

  doc.setFontSize(8);
  for (const item of items) {
    doc.text(item.serviceName, 5, y);
    y += 4;
    doc.text(`${item.quantity} x`, 5, y);
    doc.text(item.amountLabel, pageWidth - 5, y, { align: "right" });
    y += 5;
  }

  doc.line(5, y, pageWidth - 5, y);
  y += 6;

  doc.setFontSize(10);
  doc.text("Total", 5, y);
  doc.text(totalLabel, pageWidth - 5, y, { align: "right" });
  y += 6;

  doc.setFontSize(8);
  doc.text(`Payment method: ${paymentMethod.toUpperCase()}`, 5, y);
  y += 4;
  if (mpesaCode) {
    doc.text(`M-Pesa code: ${mpesaCode}`, 5, y);
    y += 4;
  }
  doc.text(`Status: ${status.toUpperCase()}`, 5, y);
  y += 8;

  doc.setFontSize(8);
  doc.text("Thank you for choosing Swats Cyber Services!", centerX, y, { align: "center" });

  doc.save(filename);
}
