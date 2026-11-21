import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Order } from "@/types";
import {
  formatDateTimeWIB,
  formatItemSummaryLine,
  formatRupiah,
  getEffectiveOrderStatus,
} from "@/lib/utils";

function formatPaymentLabel(status: Order["status_bayar"]): string {
  return status === "PAID" ? "PAID · terverifikasi" : "UNPAID";
}

function getExportDateSlug(): string {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

export function exportOrdersToExcel(orders: Order[]): void {
  const nowMs = Date.now();
  const rows = orders.map((order, idx) => ({
    No: idx + 1,
    "ID Pesanan": order.order_code,
    "Waktu Pesan": formatDateTimeWIB(order.created_at),
    Nama: order.customer_name,
    "No. WA": order.customer_wa,
    "Detail Pesanan": (order.items || []).map(formatItemSummaryLine).join("\n"),
    "Hari Pengambilan": order.pickup_day || "Kamis",
    Catatan: order.notes?.trim() || "-",
    "Total Harga": order.total_price,
    "Total Harga (Rp)": formatRupiah(order.total_price),
    "Status Pembayaran": formatPaymentLabel(order.status_bayar),
    "Status Pesanan": getEffectiveOrderStatus(order, nowMs),
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 5 },  // No
    { wch: 20 }, // ID Pesanan
    { wch: 22 }, // Waktu Pesan
    { wch: 20 }, // Nama
    { wch: 17 }, // No. WA
    { wch: 52 }, // Detail Pesanan
    { wch: 16 }, // Hari Pengambilan
    { wch: 24 }, // Catatan
    { wch: 14 }, // Total Harga
    { wch: 16 }, // Total Harga (Rp)
    { wch: 22 }, // Status Pembayaran
    { wch: 22 }, // Status Pesanan
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Pesanan");
  XLSX.writeFile(workbook, `Rekap-Pesanan-Tahu-Walik-${getExportDateSlug()}.xlsx`);
}

export function exportOrdersToPdf(orders: Order[]): void {
  const nowMs = Date.now();
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  // Brand header
  doc.setFillColor(158, 52, 14); // #9E340E
  doc.rect(0, 0, 297, 24, "F");

  doc.setTextColor(255, 227, 142); // #FFE38E
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("REKAP PESANAN PRE-ORDER — TAHU WALIK (@tahuwaliku)", 14, 11);

  doc.setTextColor(253, 246, 231); // #FDF6E7
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `Telkom University Jakarta - Kampus Minangkabau (C)  |  Dicetak: ${formatDateTimeWIB(new Date().toISOString())}`,
    14,
    18
  );

  const paidRevenue = orders
    .filter((o) => o.status_bayar === "PAID" && o.status_pesanan !== "DIBATALKAN")
    .reduce((acc, o) => acc + (o.total_price || 0), 0);

  const totalAll = orders.reduce((acc, o) => acc + (o.total_price || 0), 0);

  doc.setTextColor(66, 21, 6); // #421506
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(
    `Total Pesanan: ${orders.length}   |   Omzet Terverifikasi (PAID): ${formatRupiah(paidRevenue)}   |   Total Nilai Semua Pesanan: ${formatRupiah(totalAll)}`,
    14,
    31
  );

  const body = orders.map((order) => [
    order.order_code,
    formatDateTimeWIB(order.created_at),
    order.customer_name,
    order.customer_wa,
    (order.items || []).map(formatItemSummaryLine).join("\n"),
    order.pickup_day || "Kamis",
    order.notes?.trim() || "-",
    formatRupiah(order.total_price),
    formatPaymentLabel(order.status_bayar),
    getEffectiveOrderStatus(order, nowMs),
  ]);

  autoTable(doc, {
    startY: 35,
    head: [
      [
        "ID Pesanan",
        "Waktu",
        "Nama",
        "No. WA",
        "Detail Pesanan",
        "Ambil",
        "Catatan",
        "Total",
        "Pembayaran",
        "Status Pesanan",
      ],
    ],
    body,
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [66, 21, 6],
      valign: "top",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [122, 36, 8], // #7A2408
      textColor: [255, 227, 142], // #FFE38E
      fontStyle: "bold",
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [253, 246, 231], // #FDF6E7
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 26 },
      2: { cellWidth: 24 },
      3: { cellWidth: 24 },
      4: { cellWidth: 68 },
      5: { cellWidth: 14 },
      6: { cellWidth: 25 },
      7: { cellWidth: 20, halign: "right" },
      8: { cellWidth: 24 },
      9: { cellWidth: 24 },
    },
    margin: { left: 10, right: 10 },
  });

  doc.save(`Rekap-Pesanan-Tahu-Walik-${getExportDateSlug()}.pdf`);
}
