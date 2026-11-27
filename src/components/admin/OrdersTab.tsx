"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Loader2,
  MessageCircle,
  Search,
  StickyNote,
  Trash2,
  XCircle,
} from "lucide-react";
import { ORDER_STATUS_OPTIONS } from "@/lib/constants";
import { exportOrdersToExcel, exportOrdersToPdf } from "@/lib/export";
import {
  formatDateTimeWIB,
  formatFlavorsLabel,
  formatRupiah,
  getEffectiveOrderStatus,
  isOrderExpired,
  normalizeIndonesianWa,
} from "@/lib/utils";
import type { Order, OrderStatus, PaymentStatus } from "@/types";

interface OrdersTabProps {
  orders: Order[];
  loading: boolean;
  busyOrderId: string | null;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onTogglePayment: (orderId: string, nextStatus: PaymentStatus) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
}

type FilterKey =
  | "ALL"
  | "UNPAID"
  | "PAID"
  | "PENDING"
  | "CONFIRMED"
  | "SELESAI"
  | "DIBATALKAN"
  | "EXPIRED";

export default function OrdersTab({
  orders,
  loading,
  busyOrderId,
  onUpdateStatus,
  onTogglePayment,
  onDeleteOrder,
}: OrdersTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [confirmDeleteOrder, setConfirmDeleteOrder] = useState<Order | null>(
    null
  );

  // Live refresh clock every 30s so 24-hour auto-expiration updates automatically
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const expired = isOrderExpired(order, nowMs);
      if (filter === "UNPAID" && order.status_bayar !== "UNPAID") return false;
      if (filter === "PAID" && order.status_bayar !== "PAID") return false;
      if (filter === "EXPIRED" && !expired) return false;
      if (
        (filter === "PENDING" ||
          filter === "CONFIRMED" ||
          filter === "SELESAI" ||
          filter === "DIBATALKAN") &&
        order.status_pesanan !== filter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        order.order_code.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.customer_wa.toLowerCase().includes(q) ||
        (order.notes || "").toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, filter, nowMs]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteOrder) return;
    const id = confirmDeleteOrder.id;
    setConfirmDeleteOrder(null);
    await onDeleteOrder(id);
  };

  const getStatusBadgeStyle = (effectiveStatus: string) => {
    if (effectiveStatus.includes("Expired")) {
      return "border-red-300 bg-red-100 text-red-800";
    }
    switch (effectiveStatus) {
      case "CONFIRMED":
        return "border-blue-300 bg-blue-100 text-blue-800";
      case "SELESAI":
        return "border-emerald-300 bg-emerald-100 text-emerald-800";
      case "DIBATALKAN":
        return "border-rose-300 bg-rose-100 text-rose-800";
      default:
        return "border-amber-300 bg-amber-100 text-amber-900";
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Title + Export Buttons (Right) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8C57B] bg-white/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[#421506]">
            Kelola Pesanan ({orders.length})
          </h2>
          <p className="text-xs text-[#421506]/70">
            Urut dari terbaru · Pesanan UNPAID lebih dari 24 jam otomatis
            ditandai Expired.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() => exportOrdersToExcel(orders)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() => exportOrdersToPdf(orders)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#9E340E] px-3.5 py-2 text-xs font-extrabold text-[#FFE38E] shadow-xs transition hover:bg-[#7A2408] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            Export PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A2408]/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID pesanan, nama, atau No. WA..."
            className="w-full rounded-xl border border-[#E8C57B] bg-white py-2 pl-9 pr-3 text-xs text-[#421506] placeholder:text-[#421506]/45 focus:border-[#9E340E] focus:outline-none focus:ring-2 focus:ring-[#9E340E]/15 sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "ALL", label: "Semua" },
              { key: "UNPAID", label: "Belum Bayar" },
              { key: "PAID", label: "Paid" },
              { key: "PENDING", label: "Pending" },
              { key: "CONFIRMED", label: "Confirmed" },
              { key: "SELESAI", label: "Selesai" },
              { key: "EXPIRED", label: "Expired" },
            ] as { key: FilterKey; label: string }[]
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                filter === f.key
                  ? "bg-[#9E340E] text-[#FFE38E] shadow-xs"
                  : "border border-[#E8C57B] bg-white/80 text-[#421506] hover:bg-[#F7E8C8]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Order List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E8C57B] bg-white/80 py-16 text-[#7A2408]">
          <Loader2 className="h-7 w-7 animate-spin" />
          <p className="mt-2 text-sm font-semibold">Memuat daftar pesanan...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E8C57B] bg-white/70 py-14 text-center">
          <p className="font-display text-lg font-bold text-[#421506]">
            {orders.length === 0
              ? "Belum ada pesanan masuk"
              : "Tidak ada pesanan yang sesuai filter"}
          </p>
          <p className="mt-1 text-xs text-[#421506]/65">
            {orders.length === 0
              ? "Pesanan baru dari halaman pembeli akan muncul otomatis di sini."
              : "Coba ubah kata kunci pencarian atau pilih filter lainnya."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const expired = isOrderExpired(order, nowMs);
            const effectiveStatus = getEffectiveOrderStatus(order, nowMs);
            const isBusy = busyOrderId === order.id;
            const normalizedWa = normalizeIndonesianWa(order.customer_wa);

            return (
              <article
                key={order.id}
                className={`overflow-hidden rounded-3xl border bg-white/95 shadow-xs transition ${
                  expired
                    ? "border-red-300 bg-red-50/30"
                    : "border-[#E8C57B] hover:shadow-md"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F7E8C8] bg-[#FDF6E7]/85 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#7A2408] px-2.5 py-1 font-mono text-xs font-extrabold text-[#FFE38E]">
                      {order.order_code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${getStatusBadgeStyle(
                        effectiveStatus
                      )}`}
                    >
                      {expired && <AlertTriangle className="h-3 w-3" />}
                      {effectiveStatus}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        order.status_bayar === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {order.status_bayar === "PAID"
                        ? "PAID · terverifikasi"
                        : "UNPAID"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#421506]/70">
                    <Clock className="h-3.5 w-3.5 text-[#9E340E]" />
                    <span>{formatDateTimeWIB(order.created_at)}</span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4">
                  {/* Customer & Total */}
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="text-base font-extrabold text-[#421506]">
                        {order.customer_name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <a
                          href={`https://wa.me/${normalizedWa}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {order.customer_wa}
                        </a>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F7E8C8] px-2 py-0.5 font-bold text-[#7A2408]">
                          <CalendarDays className="h-3.5 w-3.5" />
                          Ambil: {order.pickup_day || "Kamis"}
                        </span>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#421506]/60">
                        Total Harga ({order.payment_method || "QRIS"})
                      </p>
                      <p className="font-display text-2xl font-bold text-[#9E340E]">
                        {formatRupiah(order.total_price)}
                      </p>
                    </div>
                  </div>

                  {/* Expired notice */}
                  {expired && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                      <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>
                        Status otomatis: <strong>DIBATALKAN (Expired)</strong> —
                        belum dibayar melewati batas waktu 24 jam (
                        {formatDateTimeWIB(order.expired_at)}).
                      </span>
                    </div>
                  )}

                  {/* Items Breakdown */}
                  <div className="mt-3.5 rounded-2xl border border-[#F7E8C8] bg-[#FDF6E7]/65 p-3">
                    <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#9E340E]">
                      Rincian Item Pesanan
                    </p>
                    <ul className="divide-y divide-[#E8C57B]/40">
                      {(order.items || []).map((item, idx) => (
                        <li
                          key={`${order.id}-item-${idx}`}
                          className="flex flex-col justify-between gap-1 py-2 text-xs sm:flex-row sm:items-center"
                        >
                          <div>
                            <span className="font-extrabold text-[#421506]">
                              {item.qty}× {item.product_name}
                            </span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#7A2408] ring-1 ring-[#E8C57B]/80">
                                Rasa: {formatFlavorsLabel(item)}
                              </span>
                              <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-[#9E340E] ring-1 ring-[#B84714]/30">
                                Level {item.spicy_level}
                                {item.spicy_surcharge > 0
                                  ? ` (+${formatRupiah(item.spicy_surcharge)}/porsi)`
                                  : ""}
                              </span>
                              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                                {item.daun_jeruk}
                              </span>
                            </div>
                          </div>
                          <span className="font-extrabold text-[#7A2408]">
                            {formatRupiah(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Notes */}
                  {order.notes?.trim() && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#F7E8C8]/65 px-3 py-2 text-xs text-[#421506]">
                      <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9E340E]" />
                      <div>
                        <span className="font-bold">Catatan: </span>
                        <span>{order.notes}</span>
                      </div>
                    </div>
                  )}

                  {/* Admin Controls */}
                  <div className="mt-4 flex flex-col gap-2.5 border-t border-[#F7E8C8] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Status Pesanan Dropdown */}
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`status-${order.id}`}
                          className="text-xs font-bold text-[#421506]/75"
                        >
                          Status:
                        </label>
                        <select
                          id={`status-${order.id}`}
                          disabled={isBusy}
                          value={order.status_pesanan}
                          onChange={(e) =>
                            onUpdateStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-xl border border-[#E8C57B] bg-white px-3 py-1.5 text-xs font-bold text-[#421506] focus:border-[#9E340E] focus:outline-none disabled:opacity-50"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Toggle Pembayaran */}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          onTogglePayment(
                            order.id,
                            order.status_bayar === "PAID" ? "UNPAID" : "PAID"
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-xs transition disabled:opacity-50 ${
                          order.status_bayar === "PAID"
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "border border-[#9E340E] bg-[#FDF6E7] text-[#9E340E] hover:bg-[#9E340E] hover:text-[#FFE38E]"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {order.status_bayar === "PAID"
                          ? "PAID · terverifikasi"
                          : "Verifikasi Bayar (UNPAID)"}
                      </button>
                    </div>

                    {/* Delete Order */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteOrder(order)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus Pesanan
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#421506]/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDeleteOrder(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#E8C57B] bg-[#FDF6E7] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="font-display text-lg font-bold">
                Hapus Pesanan Ini?
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#421506]/85">
              Pesanan{" "}
              <strong className="font-mono">
                {confirmDeleteOrder.order_code}
              </strong>{" "}
              atas nama <strong>{confirmDeleteOrder.customer_name}</strong> akan
              dihapus permanen dari database dan tidak dapat dikembalikan.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOrder(null)}
                className="rounded-xl border border-[#E8C57B] bg-white px-4 py-2 text-xs font-bold text-[#421506] hover:bg-[#F7E8C8]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
