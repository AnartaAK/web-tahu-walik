"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";
import {
  QRIS_MERCHANT_INFO,
  generateDynamicQris,
} from "@/lib/qris";
import {
  buildPaymentProofWhatsAppUrl,
  formatCountdown,
  formatFlavorsLabel,
  formatRupiah,
} from "@/lib/utils";
import type { Order } from "@/types";

interface QrisPaymentModalProps {
  order: Order | null;
  onClose: () => void;
}

/**
 * Membuat gambar PNG kartu QRIS siap simpan di galeri HP
 * (latar putih bersih + quiet zone lebar agar 100% terbaca di m-banking / e-wallet).
 */
async function buildDownloadableQrisPng(
  qrDataUrl: string,
  order: Order
): Promise<string> {
  return new Promise((resolve, reject) => {
    const qrImg = new Image();
    qrImg.onload = () => {
      const width = 840;
      const height = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(qrDataUrl);
        return;
      }

      // Background putih bersih
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);

      // Header oranye bata khas Tahu Walik
      const headerGrad = ctx.createLinearGradient(0, 0, width, 165);
      headerGrad.addColorStop(0, "#9E340E");
      headerGrad.addColorStop(1, "#7A2408");
      ctx.fillStyle = headerGrad;
      ctx.fillRect(0, 0, width, 165);

      // Judul header
      ctx.fillStyle = "#FFE38E";
      ctx.font = "bold 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("QRIS PEMBAYARAN", width / 2, 68);

      ctx.fillStyle = "#FDF6E7";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(
        `${QRIS_MERCHANT_INFO.merchantName} (@tahuwaliku)`,
        width / 2,
        112
      );

      ctx.fillStyle = "#E8C57B";
      ctx.font = "20px sans-serif";
      ctx.fillText(`NMID : ${QRIS_MERCHANT_INFO.nmid}`, width / 2, 146);

      // Bingkai halus sekitar QR
      const qrSize = 560;
      const qrX = (width - qrSize) / 2;
      const qrY = 205;

      ctx.strokeStyle = "#E8C57B";
      ctx.lineWidth = 4;
      ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);

      // Gambar QR Code tajam hitam-putih
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // Info nominal otomatis & ID Pesanan
      ctx.fillStyle = "#FDF6E7";
      ctx.fillRect(70, 815, width - 140, 145);
      ctx.strokeStyle = "#E8C57B";
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 815, width - 140, 145);

      ctx.fillStyle = "#7A2408";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText("TOTAL PEMBAYARAN (OTOMATIS)", width / 2, 858);

      ctx.fillStyle = "#9E340E";
      ctx.font = "bold 46px sans-serif";
      ctx.fillText(formatRupiah(order.total_price), width / 2, 912);

      ctx.fillStyle = "#421506";
      ctx.font = "20px monospace";
      ctx.fillText(
        `ID: ${order.order_code}  |  ${order.customer_name}`,
        width / 2,
        946
      );

      // Catatan kaki
      ctx.fillStyle = "#6B3418";
      ctx.font = "19px sans-serif";
      ctx.fillText(
        "Scan melalui Galeri di BCA, Mandiri, BRI, GoPay, OVO, DANA, ShopeePay, dll.",
        width / 2,
        1015
      );
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(
        "SATU QRIS UNTUK SEMUA · Telkom University Jakarta (Kampus C)",
        width / 2,
        1046
      );

      resolve(canvas.toDataURL("image/png"));
    };
    qrImg.onerror = () => reject(new Error("Gagal menyiapkan gambar QRIS."));
    qrImg.src = qrDataUrl;
  });
}

export default function QrisPaymentModal({
  order,
  onClose,
}: QrisPaymentModalProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [generatingQr, setGeneratingQr] = useState(false);
  const [downloadingQr, setDownloadingQr] = useState(false);

  const dynamicQrisPayload = useMemo(() => {
    if (!order) return "";
    return generateDynamicQris(order.total_price);
  }, [order]);

  useEffect(() => {
    if (!order) return;
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [order]);

  useEffect(() => {
    if (!dynamicQrisPayload) {
      setQrDataUrl("");
      return;
    }

    let cancelled = false;
    setGeneratingQr(true);

    QRCode.toDataURL(dynamicQrisPayload, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 640,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      })
      .finally(() => {
        if (!cancelled) setGeneratingQr(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dynamicQrisPayload]);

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

  const handleDownloadQris = async () => {
    if (!qrDataUrl) return;
    setDownloadingQr(true);
    try {
      const cardDataUrl = await buildDownloadableQrisPng(qrDataUrl, order);
      const link = document.createElement("a");
      link.href = cardDataUrl;
      link.download = `QRIS-Tahu-Walik-${order.order_code}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Fallback unduh gambar QR polos jika canvas gagal
      const link = document.createElement("a");
      link.href = qrDataUrl;
      link.download = `QRIS-Tahu-Walik-${order.order_code}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloadingQr(false);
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
                Scan QRIS Dinamis — nominal terisi otomatis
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

          {/* Dynamic QRIS Card */}
          <div className="flex flex-col items-center rounded-2xl border border-[#E8C57B] bg-white p-4 shadow-xs">
            <div className="mb-2 flex items-center gap-1.5 rounded-full bg-[#9E340E]/10 px-3 py-1 text-[11px] font-extrabold text-[#9E340E]">
              <Sparkles className="h-3.5 w-3.5" />
              QRIS DINAMIS · NOMINAL OTOMATIS
            </div>

            <div className="text-center">
              <p className="font-display text-base font-bold text-[#421506]">
                {QRIS_MERCHANT_INFO.merchantName}
              </p>
              <p className="font-mono text-[11px] text-[#421506]/65">
                NMID : {QRIS_MERCHANT_INFO.nmid}
              </p>
            </div>

            <div className="mt-3 flex min-h-[256px] w-full max-w-[272px] items-center justify-center rounded-2xl border-2 border-[#F7E8C8] bg-white p-2.5 shadow-inner">
              {generatingQr || !qrDataUrl ? (
                <div className="flex flex-col items-center gap-2 text-xs font-semibold text-[#7A2408]">
                  <Loader2 className="h-7 w-7 animate-spin" />
                  <span>Menyiapkan QRIS Dinamis...</span>
                </div>
              ) : (
                <img
                  src={qrDataUrl}
                  alt={`QRIS Dinamis Tahu Walik sebesar ${formatRupiah(order.total_price)}`}
                  className="h-60 w-60 rounded-lg object-contain"
                />
              )}
            </div>

            <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-[#FDF6E7] px-3 py-1.5 text-xs font-bold text-[#7A2408] ring-1 ring-[#E8C57B]">
              <QrCode className="h-3.5 w-3.5 text-[#9E340E]" />
              <span>
                Nominal otomatis:{" "}
                <strong className="text-[#9E340E]">
                  {formatRupiah(order.total_price)}
                </strong>
              </span>
            </div>

            <p className="mt-2 text-center text-[11px] text-[#421506]/65">
              Bisa langsung scan atau simpan gambar QRIS lalu unggah dari galeri
              di M-Banking / GoPay / OVO / DANA / ShopeePay.
            </p>

            <button
              type="button"
              disabled={!qrDataUrl || downloadingQr}
              onClick={handleDownloadQris}
              className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-[#9E340E]/30 bg-gradient-to-r from-[#FDF6E7] to-[#F7E8C8] px-4 py-2.5 text-xs font-extrabold text-[#7A2408] shadow-xs transition hover:border-[#9E340E] hover:bg-[#F7E8C8] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloadingQr ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan QRIS...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 text-[#9E340E]" />
                  Download QRIS
                </>
              )}
            </button>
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
                    ({formatFlavorsLabel(item)}, Level {item.spicy_level},{" "}
                    {item.daun_jeruk})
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
