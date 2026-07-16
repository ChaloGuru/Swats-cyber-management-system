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
