"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Loader2,
  Phone,
  QrCode,
  StickyNote,
  User,
  X,
} from "lucide-react";
import { BRAND_INFO, PICKUP_DAY_OPTIONS } from "@/lib/constants";
import { formatFlavorsLabel, formatRupiah } from "@/lib/utils";
import type { CartItem } from "@/types";

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmitOrder: (form: {
    customerName: string;
    customerWa: string;
    pickupDay: string;
    notes: string;
  }) => void;
}

export default function CheckoutModal({
  open,
  items,
  submitting,
  errorMessage,
  onClose,
  onSubmitOrder,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerWa, setCustomerWa] = useState("");
  const [pickupDay, setPickupDay] = useState<string>(BRAND_INFO.pickupDay);
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const grandTotal = items.reduce((sum, item) => sum + item.subtotal, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanWa = customerWa.trim();
    const digitsOnly = cleanWa.replace(/\D/g, "");

    if (!cleanName) {
      setValidationError("Nama pemesan wajib diisi.");
      return;
    }
    if (!cleanWa || digitsOnly.length < 9 || digitsOnly.length > 15) {
      setValidationError("Masukkan nomor WhatsApp yang valid (minimal 9 digit).");
      return;
    }

    setValidationError(null);
    onSubmitOrder({
      customerName: cleanName,
      customerWa: cleanWa,
      pickupDay: pickupDay || "Kamis",
      notes: notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#421506]/65 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div
        className="flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E8C57B] bg-[#FDF6E7] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-4 text-[#FFE38E]">
          <div>
            <h2
              id="checkout-modal-title"
              className="font-display text-xl font-bold leading-tight"
            >
              Detail Pesanan
            </h2>
            <p className="text-xs text-[#FDF6E7]/85">
              Lengkapi data dirimu untuk melanjutkan pembayaran QRIS
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal detail pesanan"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-[#FFE38E] transition hover:bg-white/25 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {/* Ringkasan Item */}
            <div className="rounded-2xl border border-[#E8C57B] bg-white/90 p-3.5">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#9E340E]">
                Ringkasan Pesanan ({items.reduce((s, i) => s + i.qty, 0)} porsi)
              </p>
              <ul className="divide-y divide-[#F7E8C8]">
                {items.map((item) => (
                  <li
                    key={item.cart_id}
                    className="flex items-start justify-between gap-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#421506]">
                        {item.qty}× {item.product_name}
                      </p>
                      <p className="text-[11px] text-[#421506]/70">
                        {formatFlavorsLabel(item)} · Level {item.spicy_level}
                        {item.spicy_surcharge > 0
                          ? ` (+${formatRupiah(item.spicy_surcharge)}/porsi)`
                          : ""}{" "}
                        · {item.daun_jeruk}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold text-[#7A2408]">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2.5 flex items-center justify-between border-t border-[#E8C57B]/70 pt-2.5">
                <span className="text-sm font-bold text-[#421506]">
                  Total Bayar
                </span>
                <span className="font-display text-lg font-bold text-[#9E340E]">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            {/* Error display */}
            {(validationError || errorMessage) && (
              <div className="flex items-start gap-2 rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{validationError || errorMessage}</span>
              </div>
            )}

            {/* Nama */}
            <div>
              <label
                htmlFor="customer-name"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#421506]"
              >
                <User className="h-3.5 w-3.5 text-[#9E340E]" />
                Nama Lengkap <span className="text-red-600">*</span>
              </label>
              <input
                id="customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Masukkan nama lengkap kamu"
                className="w-full rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm text-[#421506] placeholder:text-[#421506]/40 focus:border-[#9E340E] focus:outline-none focus:ring-2 focus:ring-[#9E340E]/20"
              />
            </div>

            {/* No. WhatsApp */}
            <div>
              <label
                htmlFor="customer-wa"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#421506]"
              >
                <Phone className="h-3.5 w-3.5 text-[#9E340E]" />
                No. WhatsApp <span className="text-red-600">*</span>
              </label>
              <input
                id="customer-wa"
                type="tel"
                inputMode="tel"
                required
                value={customerWa}
                onChange={(e) => setCustomerWa(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm text-[#421506] placeholder:text-[#421506]/40 focus:border-[#9E340E] focus:outline-none focus:ring-2 focus:ring-[#9E340E]/20"
              />
            </div>

            {/* Hari Pengambilan (Fixed Kamis) */}
            <div>
              <label
                htmlFor="pickup-day"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#421506]"
              >
                <CalendarDays className="h-3.5 w-3.5 text-[#9E340E]" />
                Hari Pengambilan
              </label>
              <select
                id="pickup-day"
                value={pickupDay}
                onChange={(e) => setPickupDay(e.target.value)}
                className="w-full rounded-xl border border-[#E8C57B] bg-[#F7E8C8]/60 px-3.5 py-2.5 text-sm font-bold text-[#421506] focus:border-[#9E340E] focus:outline-none focus:ring-2 focus:ring-[#9E340E]/20"
              >
                {PICKUP_DAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#421506]/65">
                Pengambilan pesanan dilakukan setiap hari <strong>Kamis</strong>{" "}
                di {BRAND_INFO.location}.
              </p>
            </div>

            {/* Catatan */}
            <div>
              <label
                htmlFor="order-notes"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#421506]"
              >
                <StickyNote className="h-3.5 w-3.5 text-[#9E340E]" />
                Catatan <span className="font-normal text-[#421506]/60">(opsional)</span>
              </label>
              <textarea
                id="order-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Bumbu dipisah, ambil jam 12 siang, dll."
                className="w-full resize-none rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm text-[#421506] placeholder:text-[#421506]/40 focus:border-[#9E340E] focus:outline-none focus:ring-2 focus:ring-[#9E340E]/20"
              />
            </div>

            {/* Metode Pembayaran Badge: QRIS */}
            <div className="flex items-center justify-between rounded-2xl border-2 border-[#9E340E]/25 bg-[#F7E8C8]/80 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9E340E] text-[#FFE38E]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#421506]/70">
                    Metode Pembayaran
                  </p>
                  <p className="text-sm font-extrabold text-[#421506]">
                    QRIS Dinamis (Nominal Otomatis)
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-[#9E340E] px-2.5 py-1 text-xs font-extrabold tracking-wide text-[#FFE38E]">
                QRIS
              </span>
            </div>
          </div>

          {/* Submit Footer */}
          <div className="border-t border-[#E8C57B] bg-[#F7E8C8]/90 p-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-3.5 text-sm font-extrabold text-[#FFE38E] shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan Pesanan...
                </>
              ) : (
                <>Pesan Sekarang · {formatRupiah(grandTotal)}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
