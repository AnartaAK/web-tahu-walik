"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  QrCode,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import {
  BRAND_INFO,
  FLAVOR_OPTIONS,
  SEED_PRODUCTS,
} from "@/lib/constants";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  formatFlavorsLabel,
  formatRupiah,
  generateOrderCode,
} from "@/lib/utils";
import type { CartItem, Order, Product } from "@/types";
import CustomizeModal from "./CustomizeModal";
import CartDrawer from "./CartDrawer";
import CheckoutModal from "./CheckoutModal";
import QrisPaymentModal from "./QrisPaymentModal";
import TahuWalik3DViewer from "./TahuWalik3DViewer";

const CART_STORAGE_KEY = "tahuwalik_cart_v1";
const LAST_ORDER_STORAGE_KEY = "tahuwalik_last_unpaid_order_v1";

interface StorefrontClientProps {
  initialProducts: Product[];
  supabaseReady: boolean;
}

export default function StorefrontClient({
  initialProducts,
  supabaseReady,
}: StorefrontClientProps) {
  const [products, setProducts] = useState<Product[]>(
    initialProducts.length > 0 ? initialProducts : SEED_PRODUCTS
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Modals & Drawers
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activePaymentOrder, setActivePaymentOrder] = useState<Order | null>(
    null
  );
  const [savedRecentOrder, setSavedRecentOrder] = useState<Order | null>(null);

  // Checkout submission state
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Hydrate cart & recent unpaid order from localStorage
  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const rawOrder = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
      if (rawOrder) {
        const parsedOrder: Order = JSON.parse(rawOrder);
        if (
          parsedOrder?.order_code &&
          new Date(parsedOrder.expired_at).getTime() > Date.now()
        ) {
          setSavedRecentOrder(parsedOrder);
        } else {
          localStorage.removeItem(LAST_ORDER_STORAGE_KEY);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart, hydrated]);

  // Fetch latest products from Supabase client-side so admin updates show immediately
  const refreshProducts = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;
    const { data, error } = await client
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (!error && data && data.length > 0) {
      setProducts(data as Product[]);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const handleConfirmCustomize = (
    itemData: Omit<CartItem, "cart_id">,
    editingCartId?: string
  ) => {
    if (editingCartId) {
      setCart((prev) =>
        prev.map((item) =>
          item.cart_id === editingCartId
            ? { ...itemData, cart_id: editingCartId }
            : item
        )
      );
      setEditingCartItem(null);
      return;
    }

    setCart((prev) => {
      // Merge if identical product + flavor combination + spicy_level + daun_jeruk
      const incomingFlavorKey = formatFlavorsLabel(itemData);
      const existingIndex = prev.findIndex(
        (i) =>
          i.product_id === itemData.product_id &&
          formatFlavorsLabel(i) === incomingFlavorKey &&
          i.spicy_level === itemData.spicy_level &&
          i.daun_jeruk === itemData.daun_jeruk
      );
      if (existingIndex !== -1) {
        const updated = [...prev];
        const existing = updated[existingIndex];
        const newQty = existing.qty + itemData.qty;
        updated[existingIndex] = {
          ...existing,
          qty: newQty,
          subtotal: existing.unit_price * newQty,
        };
        return updated;
      }

      const cartId = `${itemData.product_id}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      return [...prev, { ...itemData, cart_id: cartId }];
    });
  };

  const handleUpdateQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.cart_id !== cartId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          return {
            ...item,
            qty: nextQty,
            subtotal: item.unit_price * nextQty,
          };
        })
        .filter((i): i is CartItem => i !== null)
    );
  };

  const handleRemoveCartItem = (cartId: string) => {
    setCart((prev) => prev.filter((item) => item.cart_id !== cartId));
  };

  const handleEditCartItem = (item: CartItem) => {
    const matchedProduct = products.find((p) => p.id === item.product_id) || {
      id: item.product_id,
      name: item.product_name,
      price: item.base_price,
      description: "",
      image_url: item.image_url || BRAND_INFO.defaultProductImage,
      is_available: true,
      sort_order: 0,
    };
    setCartOpen(false);
    setEditingCartItem(item);
    setActiveProduct(matchedProduct);
  };

  const handleSubmitOrder = async (form: {
    customerName: string;
    customerWa: string;
    pickupDay: string;
    notes: string;
  }) => {
    if (cart.length === 0) return;

    const client = getSupabaseClient();
    if (!client) {
      setOrderError(
        "Database Supabase belum terhubung. Mohon isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di file .env.local terlebih dahulu."
      );
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);

    try {
      const now = new Date();
      const expiredAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const totalPrice = cart.reduce((sum, item) => sum + item.subtotal, 0);
      const orderItems = cart.map(({ cart_id: _ignored, ...rest }) => rest);

      let insertedOrder: Order | null = null;
      let lastErr: string | null = null;

      // Retry up to 3x in the extremely rare case of order_code collision
      for (let attempt = 0; attempt < 3; attempt++) {
        const orderCode = generateOrderCode(now);
        const { data, error } = await client
          .from("orders")
          .insert({
            order_code: orderCode,
            customer_name: form.customerName,
            customer_wa: form.customerWa,
            pickup_day: form.pickupDay,
            notes: form.notes,
            items: orderItems,
            total_price: totalPrice,
            payment_method: "QRIS",
            status_bayar: "UNPAID",
            status_pesanan: "PENDING",
            expired_at: expiredAt.toISOString(),
          })
          .select()
          .single();

        if (!error && data) {
          insertedOrder = data as Order;
          break;
        }
        lastErr = error?.message || "Gagal menyimpan pesanan.";
        if (!lastErr.toLowerCase().includes("duplicate")) {
          break;
        }
      }

      if (!insertedOrder) {
        throw new Error(
          lastErr || "Gagal menyimpan pesanan ke database. Coba lagi sebentar."
        );
      }

      setCart([]);
      setCheckoutOpen(false);
      setActivePaymentOrder(insertedOrder);
      setSavedRecentOrder(insertedOrder);
      try {
        localStorage.setItem(
          LAST_ORDER_STORAGE_KEY,
          JSON.stringify(insertedOrder)
        );
      } catch {
        // Ignore storage error
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat membuat pesanan.";
      setOrderError(message);
    } finally {
      setSubmittingOrder(false);
    }
  };

  const totalCartQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalCartPrice = cart.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#FDF6E7] text-[#421506]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E8C57B]/70 bg-[#FDF6E7]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <a href="#" className="flex items-center gap-2.5">
            <img
              src={BRAND_INFO.mascotImage}
              alt="Maskot Tahu Walik"
              className="h-10 w-10 rounded-xl bg-[#F7E8C8] p-1 object-contain ring-1 ring-[#E8C57B]"
            />
            <div>
              <span className="font-display block text-lg font-bold leading-none text-[#7A2408]">
                {BRAND_INFO.name}
              </span>
              <span className="text-[11px] font-semibold text-[#B84714]">
                {BRAND_INFO.instagram} · Pre-Order Kamis
              </span>
            </div>
          </a>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-2xl bg-[#9E340E] px-3.5 py-2 text-xs font-extrabold text-[#FFE38E] shadow-sm transition hover:bg-[#7A2408] active:scale-95 sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Keranjang</span>
            {totalCartQty > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FFE38E] px-1.5 text-[11px] font-extrabold text-[#421506]">
                {totalCartQty}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Optional warning if Supabase env is not yet configured */}
      {!supabaseReady && !isSupabaseConfigured() && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <AlertTriangle className="mr-1.5 inline h-3.5 w-3.5 text-amber-600" />
          Mode pratinjau lokal: Supabase belum dikonfigurasi di{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            .env.local
          </code>
          . Menu contoh ditampilkan untuk preview tampilan.
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 sm:pt-7">
        {/* Saved Recent Unpaid Order Quick Re-open Banner */}
        {savedRecentOrder && !activePaymentOrder && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#B84714]/35 bg-[#F7E8C8] px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <QrCode className="h-5 w-5 shrink-0 text-[#9E340E]" />
              <span>
                Pesanan terakhirmu{" "}
                <strong className="font-mono text-[#7A2408]">
                  {savedRecentOrder.order_code}
                </strong>{" "}
                menunggu pembayaran QRIS.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActivePaymentOrder(savedRecentOrder)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#9E340E] px-3 py-1.5 text-xs font-bold text-[#FFE38E] transition hover:bg-[#7A2408]"
            >
              Lihat QRIS
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Hero Banner aligned with Brand Poster */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#E8C57B] via-[#C66323] to-[#7A2408] p-5 shadow-xl sm:p-8">
          {/* Decorative warm glow */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#FFE38E]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-[#421506]/25 blur-3xl" />

          <div className="relative grid items-center gap-6 md:grid-cols-12">
            {/* Interactive 360° 3D Preview + Mascot Companion Column */}
            <div className="flex justify-center md:order-2 md:col-span-5">
              <div className="relative w-full max-w-sm rounded-3xl bg-[#FDF6E7]/95 p-3.5 shadow-xl ring-4 ring-[#FFE38E]/60 sm:p-4">
                <TahuWalik3DViewer hintText="Geser untuk memutar 360°" />
                {/* Maskot Tahu Walik tetap tampil manis di sudut hero */}
                <div className="mt-2.5 flex items-center gap-2.5 rounded-2xl border border-[#E8C57B]/80 bg-[#F7E8C8]/75 px-3 py-2">
                  <img
                    src={BRAND_INFO.mascotImage}
                    alt="Maskot Tahu Walik Street Food Snacks"
                    className="h-11 w-11 shrink-0 object-contain drop-shadow-xs"
                  />
                  <div className="min-w-0 text-left">
                    <p className="font-display text-xs font-bold leading-tight text-[#7A2408]">
                      Box Asli Tahu Walik + Basreng + Otak-otak
                    </p>
                    <p className="text-[11px] text-[#421506]/75">
                      Bisa mix 2–4 rasa sekaligus dalam 1 porsi!
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Copy Column */}
            <div className="text-center md:order-1 md:col-span-7 md:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#421506]/85 px-3.5 py-1.5 text-xs font-bold text-[#FFE38E] shadow-xs">
                <CalendarDays className="h-3.5 w-3.5" />
                OPEN PRE-ORDER · AMBIL HARI KAMIS
              </div>

              <h1 className="font-display mt-3.5 text-3xl font-bold leading-tight tracking-tight text-[#FFE38E] drop-shadow-[0_3px_0_rgba(122,36,8,0.95)] sm:text-5xl">
                TAHU WALIK
              </h1>

              <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#FDF6E7] sm:text-base">
                Sensasi gurih renyah <strong>Tahu Walik isi bakso padat</strong>
                , disajikan lengkap bersama <strong>Basreng</strong> dan{" "}
                <strong>Otak-otak</strong>. Pilihan camilan lezat dan praktis
                untuk setiap momen kamu!
              </p>

              {/* Flavor Badges */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 md:justify-start">
                <span className="mr-1 text-xs font-bold text-[#FFE38E]">
                  Tersedia Rasa:
                </span>
                {FLAVOR_OPTIONS.map((f) => (
                  <span
                    key={f.value}
                    className="rounded-lg border border-[#FFE38E]/40 bg-[#7A2408]/80 px-2.5 py-1 text-xs font-bold text-[#FFE38E]"
                  >
                    {f.value}
                  </span>
                ))}
              </div>

              {/* Location & CTA */}
              <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row md:justify-start">
                <a
                  href="#menu"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FFE38E] px-6 py-3 text-sm font-extrabold text-[#421506] shadow-lg transition hover:bg-[#FDF6E7] active:scale-[0.98] sm:w-auto"
                >
                  <UtensilsCrossed className="h-4 w-4 text-[#9E340E]" />
                  Pesan Sekarang
                </a>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDF6E7]/95">
                  <MapPin className="h-4 w-4 shrink-0 text-[#FFE38E]" />
                  <span>{BRAND_INFO.location}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Info Highlights Strip */}
        <section className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="rounded-2xl border border-[#E8C57B] bg-[#F7E8C8]/75 p-3 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-[#9E340E]" />
            <p className="mt-1 text-xs font-extrabold text-[#421506]">
              4 Rasa (Bisa Mix!)
            </p>
            <p className="text-[11px] text-[#421506]/70">
              Bojot, Balado, BBQ, Jagung
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8C57B] bg-[#F7E8C8]/75 p-3 text-center">
            <Flame className="mx-auto h-5 w-5 text-[#B84714]" />
            <p className="mt-1 text-xs font-extrabold text-[#421506]">
              Level 1 – 5
            </p>
            <p className="text-[11px] text-[#421506]/70">
              Atur pedas &amp; daun jeruk
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8C57B] bg-[#F7E8C8]/75 p-3 text-center">
            <QrCode className="mx-auto h-5 w-5 text-[#7A2408]" />
            <p className="mt-1 text-xs font-extrabold text-[#421506]">
              Bayar QRIS
            </p>
            <p className="text-[11px] text-[#421506]/70">
              Praktis, langsung order!
            </p>
          </div>
        </section>

        {/* Menu Produk Section */}
        <section id="menu" className="mt-8 scroll-mt-20">
          <div className="mb-4 flex items-end justify-between gap-2">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#B84714]">
                Daftar Menu Pre-Order
              </span>
              <h2 className="font-display text-2xl font-bold text-[#421506] sm:text-3xl">
                Pilih Paket Favoritmu
              </h2>
            </div>
            <span className="rounded-full bg-[#F7E8C8] px-3 py-1 text-xs font-bold text-[#7A2408]">
              {products.length} Menu
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const soldOut = !product.is_available;
              return (
                <article
                  key={product.id}
                  className={`group flex flex-col overflow-hidden rounded-3xl border border-[#E8C57B] bg-white/95 shadow-sm transition ${soldOut
                      ? "opacity-75"
                      : "hover:-translate-y-0.5 hover:shadow-lg"
                    }`}
                >
                  {/* Image */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7E8C8]">
                    <img
                      src={product.image_url || BRAND_INFO.defaultProductImage}
                      alt={product.name}
                      className={`h-full w-full object-cover transition duration-300 ${soldOut ? "grayscale-[45%]" : "group-hover:scale-105"
                        }`}
                    />
                    <div className="absolute left-3 top-3 rounded-xl bg-[#7A2408]/95 px-3 py-1.5 text-sm font-extrabold text-[#FFE38E] shadow-md">
                      {formatRupiah(product.price)}
                    </div>
                    {soldOut && (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#421506]/55">
                        <span className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md">
                          Stok Habis
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-lg font-bold leading-snug text-[#421506]">
                      {product.name}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#421506]/75 sm:text-sm">
                      {product.description ||
                        "Tahu Walik renyah isi bakso padat bersama Basreng dan Otak-otak."}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#7A2408]">
                      <span className="rounded-md bg-[#FDF6E7] px-2 py-0.5 ring-1 ring-[#E8C57B]">
                        Bisa Mix Rasa
                      </span>
                      <span className="rounded-md bg-[#FDF6E7] px-2 py-0.5 ring-1 ring-[#E8C57B]">
                        Level 1–5
                      </span>
                      <span className="rounded-md bg-[#FDF6E7] px-2 py-0.5 ring-1 ring-[#E8C57B]">
                        Opsi Daun Jeruk
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        setEditingCartItem(null);
                        setActiveProduct(product);
                      }}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-4 py-3 text-sm font-extrabold text-[#FFE38E] shadow-md transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-400 disabled:from-stone-400 disabled:to-stone-500 disabled:text-white"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {soldOut ? "Sedang Habis" : "Pilih & Kustomisasi"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Floating Cart Bar (Mobile-first) */}
      {totalCartQty > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 px-4">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="mx-auto flex w-full max-w-lg items-center justify-between rounded-2xl border-2 border-[#FFE38E]/50 bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-4 py-3.5 text-[#FFE38E] shadow-2xl transition hover:brightness-110 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE38E] text-sm font-extrabold text-[#421506]">
                {totalCartQty}
              </span>
              <div className="text-left">
                <p className="text-xs font-semibold text-[#FDF6E7]/85">
                  Total Keranjang
                </p>
                <p className="font-display text-base font-bold leading-tight text-[#FFE38E]">
                  {formatRupiah(totalCartPrice)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-[#421506]/40 px-3.5 py-2 text-xs font-extrabold text-[#FFE38E]">
              Lihat Keranjang
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Footer — Brand Info Only (NO admin links!) */}
      <footer className="mt-auto border-t border-[#7A2408]/30 bg-[#421506] text-[#FDF6E7]">
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="grid gap-6 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND_INFO.mascotImage}
                  alt="Logo Tahu Walik"
                  className="h-11 w-11 rounded-xl bg-[#FDF6E7] p-1 object-contain"
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#FFE38E]">
                    {BRAND_INFO.name}
                  </h3>
                  <p className="text-xs text-[#E8C57B]">
                    Usaha Mahasiswa KWU · {BRAND_INFO.instagram}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#FDF6E7]/75">
                Tahu Walik isi bakso padat disajikan hangat lengkap dengan
                Basreng dan Otak-otak. Pre-Order setiap minggu untuk pengambilan
                hari Kamis.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FFE38E]">
                Lokasi Pengambilan
              </h4>
              <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[#FDF6E7]/85">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FFE38E]" />
                <span>{BRAND_INFO.location}</span>
              </p>
              <p className="mt-2 flex items-center gap-2 text-xs text-[#FDF6E7]/85">
                <CalendarDays className="h-4 w-4 shrink-0 text-[#FFE38E]" />
                <span>Jadwal Pengambilan: Setiap Hari Kamis</span>
              </p>
            </div>

            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FFE38E]">
                Hubungi Kami
              </h4>
              <div className="mt-2.5 space-y-2 text-xs">
                <a
                  href={`https://wa.me/${BRAND_INFO.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#FDF6E7]/90 transition hover:text-[#FFE38E]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#FFE38E]" />
                  <span>
                    WhatsApp: <strong>{BRAND_INFO.contactName}</strong> (
                    {BRAND_INFO.whatsappDisplay})
                  </span>
                </a>
                <a
                  href={BRAND_INFO.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#FDF6E7]/90 transition hover:text-[#FFE38E]"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-[#FFE38E]" />
                  <span>Instagram: {BRAND_INFO.instagram}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4 text-center text-[11px] text-[#FDF6E7]/60">
            © {new Date().getFullYear()} {BRAND_INFO.name} ({BRAND_INFO.instagram}
            ) · {BRAND_INFO.location}
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <CustomizeModal
        product={activeProduct}
        editingItem={editingCartItem}
        onClose={() => {
          setActiveProduct(null);
          setEditingCartItem(null);
        }}
        onConfirm={handleConfirmCustomize}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onEditItem={handleEditCartItem}
        onCheckout={() => {
          setCartOpen(false);
          setOrderError(null);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        submitting={submittingOrder}
        errorMessage={orderError}
        onClose={() => setCheckoutOpen(false)}
        onSubmitOrder={handleSubmitOrder}
      />

      <QrisPaymentModal
        order={activePaymentOrder}
        onClose={() => setActivePaymentOrder(null)}
      />
    </div>
  );
}
