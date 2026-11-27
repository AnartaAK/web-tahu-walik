"use client";

import { useEffect } from "react";
import {
  ArrowRight,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { formatFlavorsLabel, formatRupiah } from "@/lib/utils";
import type { CartItem } from "@/types";

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onEditItem: (item: CartItem) => void;
  onCheckout: () => void;
}

export default function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onEditItem,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
  const grandTotal = items.reduce((sum, item) => sum + item.subtotal, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#421506]/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja"
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FDF6E7] shadow-2xl border-l border-[#E8C57B]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-4 text-[#FFE38E]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                Keranjang Belanja
              </h2>
              <p className="text-xs text-[#FDF6E7]/85">
                {totalQty} porsi dipilih
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-[#FFE38E] transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#F7E8C8] text-[#9E340E]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="font-display text-lg font-bold text-[#421506]">
                Keranjang masih kosong
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#421506]/70">
                Yuk pilih menu Tahu Walik favoritmu dan atur rasa serta level
                pedasnya!
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.cart_id}
                  className="rounded-2xl border border-[#E8C57B] bg-white/90 p-3.5 shadow-xs"
                >
                  <div className="flex gap-3">
                    <img
                      src={item.image_url || "/produk-tahu-walik.jpg"}
                      alt={item.product_name}
                      className="h-16 w-16 shrink-0 rounded-xl border border-[#E8C57B]/70 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-extrabold leading-snug text-[#421506]">
                          {item.product_name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cart_id)}
                          aria-label={`Hapus ${item.product_name}`}
                          className="rounded-lg p-1 text-[#9E340E]/70 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Customization pills */}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <span className="rounded-md bg-[#F7E8C8] px-2 py-0.5 text-[11px] font-semibold text-[#7A2408]">
                          Rasa: {formatFlavorsLabel(item)}
                        </span>
                        <span className="rounded-md bg-[#B84714]/12 px-2 py-0.5 text-[11px] font-semibold text-[#9E340E]">
                          Level {item.spicy_level}
                          {item.spicy_surcharge > 0
                            ? ` (+${formatRupiah(item.spicy_surcharge)})`
                            : ""}
                        </span>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          {item.daun_jeruk}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Qty & subtotal footer */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#F7E8C8] pt-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditItem(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E8C57B] bg-[#FDF6E7] px-2.5 py-1 text-xs font-bold text-[#7A2408] transition hover:bg-[#F7E8C8]"
                      >
                        <Pencil className="h-3 w-3" />
                        Ubah
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cart_id, -1)}
                          aria-label="Kurangi jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E8C57B] bg-[#FDF6E7] text-[#7A2408] hover:bg-[#F7E8C8]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[22px] text-center text-xs font-extrabold text-[#421506]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cart_id, 1)}
                          aria-label="Tambah jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#9E340E] text-[#FFE38E] hover:bg-[#7A2408]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-extrabold text-[#9E340E]">
                        {formatRupiah(item.subtotal)}
                      </p>
                      <p className="text-[10px] text-[#421506]/60">
                        {formatRupiah(item.unit_price)} × {item.qty}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer checkout */}
        {items.length > 0 && (
          <div className="border-t border-[#E8C57B] bg-[#F7E8C8]/90 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#421506]/80">
                Total Bayar ({totalQty} porsi)
              </span>
              <span className="font-display text-xl font-bold text-[#7A2408]">
                {formatRupiah(grandTotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-3.5 text-sm font-extrabold text-[#FFE38E] shadow-lg transition hover:brightness-110 active:scale-[0.99]"
            >
              Checkout · Detail Pesanan
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
