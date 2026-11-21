"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  RefreshCw,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { BRAND_INFO, SEED_PRODUCTS } from "@/lib/constants";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { formatRupiah, isOrderExpired } from "@/lib/utils";
import type { Order, OrderStatus, PaymentStatus, Product } from "@/types";
import OrdersTab from "./OrdersTab";
import ProductsTab from "./ProductsTab";

type ActiveTab = "orders" | "products";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const configured = isSupabaseConfigured();

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((current) => (current?.text === text ? null : current));
    }, 3200);
  }, []);

  const fetchOrders = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setLoadingOrders(false);
      return;
    }
    setLoadingOrders(true);
    const { data, error } = await client
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      showToast("error", `Gagal memuat pesanan: ${error.message}`);
    } else {
      setOrders((data || []) as Order[]);
    }
    setLoadingOrders(false);
  }, [showToast]);

  const fetchProducts = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setProducts(SEED_PRODUCTS);
      setLoadingProducts(false);
      return;
    }
    setLoadingProducts(true);
    const { data, error } = await client
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      showToast("error", `Gagal memuat menu: ${error.message}`);
    } else {
      setProducts((data || []) as Product[]);
    }
    setLoadingProducts(false);
  }, [showToast]);

  useEffect(() => {
    fetchOrders();
    fetchProducts();
  }, [fetchOrders, fetchProducts]);

  // --- Order Mutations ---
  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    const client = getSupabaseClient();
    if (!client) {
      showToast("error", "Supabase belum terhubung.");
      return;
    }
    setBusyOrderId(orderId);
    const { error } = await client
      .from("orders")
      .update({ status_pesanan: status })
      .eq("id", orderId);

    if (error) {
      showToast("error", `Gagal memperbarui status: ${error.message}`);
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status_pesanan: status } : o
        )
      );
      showToast("success", `Status pesanan diubah menjadi ${status}.`);
    }
    setBusyOrderId(null);
  };

  const handleTogglePaymentStatus = async (
    orderId: string,
    nextStatus: PaymentStatus
  ) => {
    const client = getSupabaseClient();
    if (!client) {
      showToast("error", "Supabase belum terhubung.");
      return;
    }
    setBusyOrderId(orderId);
    const { error } = await client
      .from("orders")
      .update({ status_bayar: nextStatus })
      .eq("id", orderId);

    if (error) {
      showToast("error", `Gagal memperbarui pembayaran: ${error.message}`);
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status_bayar: nextStatus } : o
        )
      );
      showToast(
        "success",
        nextStatus === "PAID"
          ? "Pembayaran diverifikasi (PAID · terverifikasi)."
          : "Status pembayaran dikembalikan ke UNPAID."
      );
    }
    setBusyOrderId(null);
  };

  const handleDeleteOrder = async (orderId: string) => {
    const client = getSupabaseClient();
    if (!client) {
      showToast("error", "Supabase belum terhubung.");
      return;
    }
    setBusyOrderId(orderId);
    const { error } = await client.from("orders").delete().eq("id", orderId);

    if (error) {
      showToast("error", `Gagal menghapus pesanan: ${error.message}`);
    } else {
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      showToast("success", "Pesanan berhasil dihapus.");
    }
    setBusyOrderId(null);
  };

  // --- Product Mutations ---
  const handleCreateProduct = async (payload: Omit<Product, "id">) => {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error("Supabase belum terhubung. Konfigurasi .env.local dulu.");
    }
    const { data, error } = await client
      .from("products")
      .insert(payload)
      .select()
      .single();

    if (error) throw new Error(error.message);
    setProducts((prev) => [...prev, data as Product]);
    showToast("success", `Produk "${payload.name}" berhasil ditambahkan.`);
  };

  const handleUpdateProduct = async (
    id: string,
    payload: Partial<Omit<Product, "id">>
  ) => {
    const client = getSupabaseClient();
    if (!client) {
      showToast("error", "Supabase belum terhubung.");
      return;
    }
    const { data, error } = await client
      .from("products")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      showToast("error", `Gagal memperbarui produk: ${error.message}`);
      throw new Error(error.message);
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? (data as Product) : p))
    );
    showToast("success", "Perubahan menu berhasil disimpan.");
  };

  const handleDeleteProduct = async (id: string) => {
    const client = getSupabaseClient();
    if (!client) {
      showToast("error", "Supabase belum terhubung.");
      return;
    }
    const { error } = await client.from("products").delete().eq("id", id);
    if (error) {
      showToast("error", `Gagal menghapus produk: ${error.message}`);
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast("success", "Produk berhasil dihapus.");
  };

  // Summary metrics
  const stats = useMemo(() => {
    const nowMs = Date.now();
    const totalOrders = orders.length;
    const paidOrders = orders.filter((o) => o.status_bayar === "PAID");
    const unpaidActive = orders.filter(
      (o) =>
        o.status_bayar === "UNPAID" &&
        !isOrderExpired(o, nowMs) &&
        o.status_pesanan !== "DIBATALKAN"
    ).length;
    const verifiedRevenue = paidOrders
      .filter((o) => o.status_pesanan !== "DIBATALKAN")
      .reduce((sum, o) => sum + (o.total_price || 0), 0);

    return {
      totalOrders,
      paidCount: paidOrders.length,
      unpaidActive,
      verifiedRevenue,
    };
  }, [orders]);

  return (
    <div className="min-h-screen bg-[#FDF6E7] text-[#421506]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#7A2408]/30 bg-gradient-to-r from-[#9E340E] to-[#7A2408] text-[#FDF6E7] shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_INFO.mascotImage}
              alt="Tahu Walik Admin"
              className="h-10 w-10 rounded-xl bg-[#FDF6E7] p-1 object-contain shadow-xs"
            />
            <div>
              <h1 className="font-display text-lg font-bold leading-tight text-[#FFE38E] sm:text-xl">
                Admin Dashboard · {BRAND_INFO.name}
              </h1>
              <p className="text-[11px] text-[#FDF6E7]/80">
                {BRAND_INFO.instagram} · {BRAND_INFO.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchOrders();
                fetchProducts();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-[#FFE38E] transition hover:bg-white/25"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  loadingOrders || loadingProducts ? "animate-spin" : ""
                }`}
              />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFE38E] px-3 py-2 text-xs font-extrabold text-[#421506] transition hover:bg-[#FDF6E7]"
            >
              <span>Lihat Toko</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* Toast feedback */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold shadow-xl ${
              toast.type === "success"
                ? "bg-emerald-700 text-white"
                : "bg-red-700 text-white"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Supabase Setup Notice if env missing */}
        {!configured && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold">Supabase Belum Dikonfigurasi</p>
              <p className="mt-0.5 leading-relaxed">
                Isi{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  NEXT_PUBLIC_SUPABASE_URL
                </code>{" "}
                dan{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                pada file{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                  .env.local
                </code>{" "}
                lalu jalankan <code className="font-mono">schema.sql</code> di
                Supabase SQL Editor agar data pesanan &amp; produk tersimpan
                online.
              </p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E8C57B] bg-white/90 p-4 shadow-xs">
            <p className="text-xs font-semibold text-[#421506]/65">
              Total Pesanan
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-[#421506]">
              {stats.totalOrders}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8C57B] bg-white/90 p-4 shadow-xs">
            <p className="text-xs font-semibold text-[#421506]/65">
              Terverifikasi (PAID)
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-emerald-700">
              {stats.paidCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8C57B] bg-white/90 p-4 shadow-xs">
            <p className="text-xs font-semibold text-[#421506]/65">
              Menunggu Bayar (Aktif)
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-[#B84714]">
              {stats.unpaidActive}
            </p>
          </div>
          <div className="rounded-2xl border border-[#9E340E]/30 bg-gradient-to-br from-[#F7E8C8] to-[#FFE38E]/60 p-4 shadow-xs">
            <p className="flex items-center gap-1 text-xs font-bold text-[#7A2408]">
              <Wallet className="h-3.5 w-3.5" />
              Omzet Terverifikasi
            </p>
            <p className="font-display mt-1 text-xl font-bold text-[#7A2408] sm:text-2xl">
              {formatRupiah(stats.verifiedRevenue)}
            </p>
          </div>
        </section>

        {/* Main 2-Tab Navigation */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-[#E8C57B] bg-[#F7E8C8]/80 p-1.5 sm:inline-flex">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "orders"
                ? "bg-gradient-to-r from-[#9E340E] to-[#7A2408] text-[#FFE38E] shadow-sm"
                : "text-[#421506]/80 hover:bg-[#FDF6E7]"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Kelola Pesanan
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              activeTab === "products"
                ? "bg-gradient-to-r from-[#9E340E] to-[#7A2408] text-[#FFE38E] shadow-sm"
                : "text-[#421506]/80 hover:bg-[#FDF6E7]"
            }`}
          >
            <UtensilsCrossed className="h-4 w-4" />
            Kelola Menu / Produk
          </button>
        </div>

        {/* Active Tab View */}
        {activeTab === "orders" ? (
          <OrdersTab
            orders={orders}
            loading={loadingOrders}
            busyOrderId={busyOrderId}
            onUpdateStatus={handleUpdateOrderStatus}
            onTogglePayment={handleTogglePaymentStatus}
            onDeleteOrder={handleDeleteOrder}
          />
        ) : (
          <ProductsTab
            products={products}
            loading={loadingProducts}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}
      </main>
    </div>
  );
}
