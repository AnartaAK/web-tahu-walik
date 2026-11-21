"use client";

import { useEffect, useState } from "react";
import { Flame, Leaf, Minus, Plus, ShoppingBag, Sparkles, X } from "lucide-react";
import {
  DAUN_JERUK_OPTIONS,
  FLAVOR_OPTIONS,
  SPICY_LEVEL_OPTIONS,
} from "@/lib/constants";
import { formatRupiah, getSpicySurcharge } from "@/lib/utils";
import type {
  CartItem,
  DaunJerukOption,
  FlavorOption,
  Product,
  SpicyLevel,
} from "@/types";

interface CustomizeModalProps {
  product: Product | null;
  editingItem?: CartItem | null;
  onClose: () => void;
  onConfirm: (item: Omit<CartItem, "cart_id">, editingCartId?: string) => void;
}

export default function CustomizeModal({
  product,
  editingItem,
  onClose,
  onConfirm,
}: CustomizeModalProps) {
  const [flavor, setFlavor] = useState<FlavorOption>("Bojot");
  const [spicyLevel, setSpicyLevel] = useState<SpicyLevel>(1);
  const [daunJeruk, setDaunJeruk] = useState<DaunJerukOption>("Pakai Daun Jeruk");
  const [qty, setQty] = useState<number>(1);

  useEffect(() => {
    if (editingItem) {
      setFlavor(editingItem.flavor);
      setSpicyLevel(editingItem.spicy_level);
      setDaunJeruk(editingItem.daun_jeruk);
      setQty(editingItem.qty);
    } else if (product) {
      setFlavor("Bojot");
      setSpicyLevel(1);
      setDaunJeruk("Pakai Daun Jeruk");
      setQty(1);
    }
  }, [product, editingItem]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const spicySurcharge = getSpicySurcharge(spicyLevel);
  const unitPrice = product.price + spicySurcharge;
  const subtotal = unitPrice * qty;

  const handleSubmit = () => {
    onConfirm(
      {
        product_id: product.id,
        product_name: product.name,
        base_price: product.price,
        spicy_surcharge: spicySurcharge,
        unit_price: unitPrice,
        qty,
        flavor,
        spicy_level: spicyLevel,
        daun_jeruk: daunJeruk,
        subtotal,
        image_url: product.image_url,
      },
      editingItem?.cart_id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#421506]/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-modal-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-[#FDF6E7] shadow-2xl border border-[#E8C57B] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with product preview */}
        <div className="relative flex items-center gap-3.5 bg-gradient-to-r from-[#9E340E] to-[#7A2408] p-4 text-[#FDF6E7]">
          <img
            src={product.image_url || "/produk-tahu-walik.jpg"}
            alt={product.name}
            className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#FFE38E]/70 object-cover shadow-md"
          />
          <div className="min-w-0 flex-1 pr-8">
            <span className="inline-block rounded-full bg-[#FFE38E]/20 px-2 py-0.5 text-[11px] font-semibold text-[#FFE38E]">
              {editingItem ? "Ubah Kustomisasi" : "Kustomisasi Pesanan"}
            </span>
            <h3
              id="customize-modal-title"
              className="font-display truncate text-lg font-bold text-[#FFE38E]"
            >
              {product.name}
            </h3>
            <p className="text-sm font-semibold text-[#FDF6E7]/90">
              Harga dasar: {formatRupiah(product.price)} / porsi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-[#FFE38E] transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable options */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {product.description && (
            <p className="rounded-xl bg-[#F7E8C8]/70 px-3.5 py-2.5 text-xs leading-relaxed text-[#421506]/85">
              {product.description}
            </p>
          )}

          {/* 1. Pilih Rasa */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-bold text-[#421506]">
                <Sparkles className="h-4 w-4 text-[#B84714]" />
                Pilih Rasa
              </label>
              <span className="rounded-full bg-[#9E340E]/10 px-2 py-0.5 text-[11px] font-semibold text-[#9E340E]">
                Wajib pilih 1
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {FLAVOR_OPTIONS.map((opt) => {
                const active = flavor === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFlavor(opt.value)}
                    className={`rounded-2xl border-2 p-3 text-left transition ${
                      active
                        ? "border-[#9E340E] bg-[#9E340E] text-[#FFE38E] shadow-md"
                        : "border-[#E8C57B] bg-white/80 text-[#421506] hover:border-[#B84714]"
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.value}</div>
                    <div
                      className={`mt-0.5 text-[11px] leading-snug ${
                        active ? "text-[#FDF6E7]/90" : "text-[#421506]/65"
                      }`}
                    >
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Pilih Level Pedas */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-bold text-[#421506]">
                <Flame className="h-4 w-4 text-[#B84714]" />
                Pilih Level Pedas
              </label>
              <span className="text-[11px] font-medium text-[#7A2408]">
                Level 4 &amp; 5 +Rp1.000/porsi
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {SPICY_LEVEL_OPTIONS.map((opt) => {
                const active = spicyLevel === opt.level;
                const isExtra = opt.surcharge > 0;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => setSpicyLevel(opt.level)}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-2.5 text-center transition ${
                      active
                        ? "border-[#9E340E] bg-[#9E340E] text-[#FFE38E] shadow-md"
                        : "border-[#E8C57B] bg-white/80 text-[#421506] hover:border-[#B84714]"
                    }`}
                  >
                    <span className="text-xs font-extrabold">{opt.label}</span>
                    <span
                      className={`mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-[#FFE38E]/20 text-[#FFE38E]"
                          : isExtra
                            ? "bg-[#B84714]/15 text-[#9E340E]"
                            : "bg-[#F7E8C8] text-[#421506]/70"
                      }`}
                    >
                      {isExtra ? "+Rp1.000" : "+Rp0"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Pilih Daun Jeruk */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-sm font-bold text-[#421506]">
                <Leaf className="h-4 w-4 text-emerald-700" />
                Opsi Daun Jeruk
              </label>
              <span className="text-[11px] font-medium text-[#421506]/65">
                Gratis
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {DAUN_JERUK_OPTIONS.map((opt) => {
                const active = daunJeruk === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDaunJeruk(opt)}
                    className={`rounded-2xl border-2 px-3 py-3 text-center text-xs font-bold transition sm:text-sm ${
                      active
                        ? "border-[#9E340E] bg-[#9E340E] text-[#FFE38E] shadow-md"
                        : "border-[#E8C57B] bg-white/80 text-[#421506] hover:border-[#B84714]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Jumlah Porsi */}
          <section className="flex items-center justify-between rounded-2xl border border-[#E8C57B] bg-white/85 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-[#421506]">Jumlah Porsi</p>
              <p className="text-xs text-[#421506]/70">
                {formatRupiah(unitPrice)} / porsi
                {spicySurcharge > 0 && (
                  <span className="ml-1 font-semibold text-[#B84714]">
                    (termasuk +{formatRupiah(spicySurcharge)} pedas)
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="Kurangi porsi"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8C57B] bg-[#FDF6E7] text-[#7A2408] transition hover:bg-[#F7E8C8] disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[28px] text-center text-base font-extrabold text-[#421506]">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                aria-label="Tambah porsi"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9E340E] text-[#FFE38E] transition hover:bg-[#7A2408]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Sticky Footer CTA */}
        <div className="border-t border-[#E8C57B] bg-[#F7E8C8]/90 p-4">
          <button
            type="button"
            onClick={handleSubmit}
            className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-3.5 text-sm font-extrabold text-[#FFE38E] shadow-lg transition hover:brightness-110 active:scale-[0.99]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              {editingItem ? "Simpan Perubahan" : "Tambah ke Keranjang"}
            </span>
            <span className="rounded-xl bg-[#421506]/35 px-3 py-1 text-sm font-extrabold text-[#FFE38E]">
              {formatRupiah(subtotal)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
