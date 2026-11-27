import {
  BRAND_INFO,
  FLAVOR_OPTIONS,
  SPICY_LEVEL_OPTIONS,
} from "@/lib/constants";
import type { FlavorOption, Order, OrderItem, SpicyLevel } from "@/types";

const CANONICAL_FLAVOR_ORDER: FlavorOption[] = FLAVOR_OPTIONS.map(
  (item) => item.value
);

export function sortFlavorsCanonical(flavors: FlavorOption[]): FlavorOption[] {
  const unique = Array.from(new Set(flavors));
  return unique.sort((a, b) => {
    const idxA = CANONICAL_FLAVOR_ORDER.indexOf(a);
    const idxB = CANONICAL_FLAVOR_ORDER.indexOf(b);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });
}

/**
 * Mengambil array rasa secara aman baik dari format baru (`flavors: string[]`)
 * maupun format pesanan lama (`flavor: "Bojot"` atau `"Bojot + Balado"`).
 */
export function normalizeFlavors(
  item?: { flavor?: string | null; flavors?: string[] | null } | null
): FlavorOption[] {
  const validSet = new Set<string>(CANONICAL_FLAVOR_ORDER);

  if (Array.isArray(item?.flavors) && item.flavors.length > 0) {
    const matched = item.flavors
      .map((f) => (typeof f === "string" ? f.trim() : ""))
      .filter((f): f is FlavorOption => validSet.has(f));
    if (matched.length > 0) {
      return sortFlavorsCanonical(matched);
    }
  }

  if (typeof item?.flavor === "string" && item.flavor.trim()) {
    const parts = item.flavor
      .split(/[+,]/)
      .map((p) => p.trim())
      .filter((p): p is FlavorOption => validSet.has(p));
    if (parts.length > 0) {
      return sortFlavorsCanonical(parts);
    }
  }

  return ["Bojot"];
}

/**
 * Menghasilkan label tampilan rasa yang rapi (misal: "Bojot" atau "Bojot + Balado").
 * Aman untuk data lama yang hanya menyimpan string tunggal maupun data baru multi-rasa.
 */
export function formatFlavorsLabel(
  item?: { flavor?: string | null; flavors?: string[] | null } | null
): string {
  if (Array.isArray(item?.flavors) && item.flavors.length > 0) {
    const cleaned = item.flavors
      .map((f) => (typeof f === "string" ? f.trim() : ""))
      .filter(Boolean);
    if (cleaned.length > 0) {
      return cleaned.join(" + ");
    }
  }
  if (typeof item?.flavor === "string" && item.flavor.trim()) {
    return item.flavor.trim();
  }
  return "-";
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp${safe.toLocaleString("id-ID")}`;
}

export function getSpicySurcharge(level: SpicyLevel): number {
  const found = SPICY_LEVEL_OPTIONS.find((item) => item.level === level);
  return found ? found.surcharge : 0;
}

export function generateOrderCode(now: Date = new Date()): string {
  // Format tanggal berdasarkan zona waktu Jakarta (WIB)
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const datePart = formatter.format(now).replace(/-/g, "");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TW-${datePart}-${randomPart}`;
}

export function formatDateTimeWIB(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

export function isOrderExpired(order: Order, nowMs: number = Date.now()): boolean {
  if (order.status_bayar !== "UNPAID") return false;
  const expiredMs = new Date(order.expired_at).getTime();
  if (Number.isNaN(expiredMs)) return false;
  return nowMs >= expiredMs;
}

export function getEffectiveOrderStatus(
  order: Order,
  nowMs: number = Date.now()
): string {
  if (isOrderExpired(order, nowMs)) {
    return "DIBATALKAN (Expired)";
  }
  return order.status_pesanan;
}

export function formatCountdown(remainingMs: number): {
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
} {
  if (remainingMs <= 0) {
    return { hours: "00", minutes: "00", seconds: "00", expired: true };
  }
  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    expired: false,
  };
}

export function normalizeIndonesianWa(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function formatItemSummaryLine(item: OrderItem): string {
  const surchargeText =
    item.spicy_surcharge > 0 ? ` (+${formatRupiah(item.spicy_surcharge)}/porsi)` : "";
  const flavorLabel = formatFlavorsLabel(item);
  return `${item.qty}x ${item.product_name} [Rasa: ${flavorLabel}, Level ${item.spicy_level}${surchargeText}, ${item.daun_jeruk}]`;
}

export function buildPaymentProofWhatsAppUrl(order: Order): string {
  const itemLines = (order.items || [])
    .map((item, idx) => {
      const surchargeText =
        item.spicy_surcharge > 0
          ? ` (+${formatRupiah(item.spicy_surcharge)}/porsi)`
          : "";
      const flavorLabel = formatFlavorsLabel(item);
      return [
        `${idx + 1}. ${item.product_name} x${item.qty}`,
        `   - Rasa: ${flavorLabel}`,
        `   - Level: Level ${item.spicy_level}${surchargeText}`,
        `   - Daun Jeruk: ${item.daun_jeruk}`,
        `   - Subtotal: ${formatRupiah(item.subtotal)}`,
      ].join("\n");
    })
    .join("\n");

  const lines = [
    `Halo Kak ${BRAND_INFO.contactName} (${BRAND_INFO.instagram})! 👋`,
    `Saya ingin mengirimkan bukti pembayaran Pre-Order *${BRAND_INFO.name}* via QRIS.`,
    ``,
    `*ID Pesanan:* ${order.order_code}`,
    `*Nama:* ${order.customer_name}`,
    `*No. WhatsApp:* ${order.customer_wa}`,
    `*Hari Pengambilan:* ${order.pickup_day}`,
    ``,
    `*Detail Pesanan:*`,
    itemLines,
    ``,
    ...(order.notes?.trim() ? [`*Catatan:* ${order.notes.trim()}`, ``] : []),
    `*Total Bayar:* ${formatRupiah(order.total_price)}`,
    ``,
    `Berikut saya lampirkan screenshot bukti pembayaran QRIS-nya ya kak. Terima kasih! 🙏`,
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${BRAND_INFO.whatsappNumber}?text=${encoded}`;
}
