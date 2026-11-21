"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MessageCircle,
  X,
} from "lucide-react";
import { BRAND_INFO } from "@/lib/constants";
import {
  buildPaymentProofWhatsAppUrl,
  formatCountdown,
  formatRupiah,
} from "@/lib/utils";
import type { Order } from "@/types";

interface QrisPaymentModalProps {
  order: Order | null;
  onClose: () => void;
}

export default function QrisPaymentModal({
  order,
  onClose,
}: QrisPaymentModalProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  useEffect(() => {
    if (!order) return;
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [order]);

  if (!order) return null;

  const remainingMs = new Date(order.expired_at).getTime() - nowMs;
  const countdown = formatCountdown(remainingMs);
  const waUrl = buildPaymentProofWhatsAppUrl(order);

  const handleCopy = async (text: string, type: "code" | "amount") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedAmount(true);
        setTimeout(() => setCopiedAmount(false), 2000);
      }
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#421506]/70 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qris-modal-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E8C57B] bg-[#FDF6E7] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-4 text-[#FFE38E]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[#FFE38E]" />
            <div>
              <h2
                id="qris-modal-title"
                className="font-display text-lg font-bold leading-tight"
              >
                Pesanan Berhasil Dibuat!
              </h2>
              <p className="text-xs text-[#FDF6E7]/85">
                Scan QRIS di bawah untuk menyelesaikan pembayaran
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup halaman pembayaran QRIS"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-[#FFE38E] transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Order ID & Nominal */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E8C57B] bg-white p-3">
              <p className="text-[11px] font-semibold text-[#421506]/65">
                ID Pesanan
              </p>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-extrabold text-[#421506]">
                  {order.order_code}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(order.order_code, "code")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F7E8C8] px-2 py-1 text-[11px] font-bold text-[#7A2408] hover:bg-[#E8C57B]/70"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3 w-3" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#9E340E]/30 bg-[#F7E8C8]/75 p-3">
              <p className="text-[11px] font-semibold text-[#7A2408]">
                Total yang Harus Dibayar
              </p>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <span className="font-display text-lg font-bold text-[#9E340E]">
                  {formatRupiah(order.total_price)}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(String(order.total_price), "amount")}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#9E340E] px-2 py-1 text-[11px] font-bold text-[#FFE38E] hover:bg-[#7A2408]"
                >
                  {copiedAmount ? (
                    <>
                      <Check className="h-3 w-3" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Countdown 24 Jam */}
          <div
            className={`rounded-2xl border p-3.5 text-center ${
              countdown.expired
                ? "border-red-300 bg-red-50 text-red-800"
                : "border-[#B84714]/40 bg-gradient-to-r from-[#FFE38E]/45 via-[#F7E8C8] to-[#FFE38E]/45 text-[#421506]"
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#9E340E]">
              <Clock className="h-4 w-4" />
              {countdown.expired
                ? "Batas Waktu Pembayaran Berakhir"
                : "Batas Waktu Pembayaran (24 Jam)"}
            </div>

            <div className="mt-2 flex items-center justify-center gap-2 font-mono text-2xl font-extrabold">
              <span className="rounded-xl bg-[#7A2408] px-3 py-1.5 text-[#FFE38E] shadow-xs">
                {countdown.hours}
              </span>
              <span className="text-[#7A2408]">:</span>
              <span className="rounded-xl bg-[#7A2408] px-3 py-1.5 text-[#FFE38E] shadow-xs">
                {countdown.minutes}
              </span>
              <span className="text-[#7A2408]">:</span>
              <span className="rounded-xl bg-[#7A2408] px-3 py-1.5 text-[#FFE38E] shadow-xs">
                {countdown.seconds}
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#421506]/85">
              Selesaikan pembayaran dalam waktu 24 jam. Jika melewati batas
              waktu, pesanan akan otomatis dibatalkan.
            </p>
          </div>

          {/* QRIS Image */}
          <div className="flex flex-col items-center rounded-2xl border border-[#E8C57B] bg-white p-4 shadow-xs">
            <img
              src={BRAND_INFO.qrisImage}
              alt="QRIS Pembayaran Tahu Walik"
              className="max-h-80 w-auto rounded-xl border border-[#F7E8C8] object-contain"
            />
            <a
              href={BRAND_INFO.qrisImage}
              download="QRIS-Tahu-Walik.jpg"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#E8C57B] bg-[#FDF6E7] px-3.5 py-2 text-xs font-bold text-[#7A2408] transition hover:bg-[#F7E8C8]"
            >
              <Download className="h-3.5 w-3.5" />
              Download Gambar QRIS
            </a>
          </div>

          {/* Order Detail Summary */}
          <div className="rounded-2xl border border-[#E8C57B]/80 bg-white/85 p-3.5 text-xs">
            <div className="mb-2 flex items-center justify-between border-b border-[#F7E8C8] pb-2">
              <span className="font-bold text-[#421506]">
                Pemesan: {order.customer_name}
              </span>
              <span className="rounded-full bg-[#F7E8C8] px-2.5 py-0.5 font-bold text-[#7A2408]">
                Ambil: {order.pickup_day}
              </span>
            </div>
            <ul className="space-y-1.5">
              {order.items.map((item, idx) => (
                <li
                  key={`${item.product_id}-${idx}`}
                  className="flex items-start justify-between gap-2"
                >
                  <span className="text-[#421506]/85">
                    <strong>
                      {item.qty}× {item.product_name}
                    </strong>{" "}
                    ({item.flavor}, Level {item.spicy_level}, {item.daun_jeruk})
                  </span>
                  <span className="shrink-0 font-bold text-[#7A2408]">
                    {formatRupiah(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
            {order.notes && (
              <p className="mt-2 border-t border-[#F7E8C8] pt-2 text-[#421506]/75">
                <strong>Catatan:</strong> {order.notes}
              </p>
            )}
          </div>
        </div>

        {/* Sticky Footer WhatsApp CTA */}
        <div className="space-y-2 border-t border-[#E8C57B] bg-[#F7E8C8]/95 p-4">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1F9D55] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-[#198246] active:scale-[0.99]"
          >
            <MessageCircle className="h-5 w-5" />
            Kirim Bukti Pembayaran via WhatsApp
          </a>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl py-2 text-center text-xs font-bold text-[#7A2408] transition hover:bg-[#E8C57B]/35"
          >
            Kembali ke Menu
          </button>
        </div>
      </div>
    </div>
  );
}
