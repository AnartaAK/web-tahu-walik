"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { BRAND_INFO } from "@/lib/constants";
import { uploadProductImage } from "@/lib/supabase";
import { formatRupiah } from "@/lib/utils";
import type { Product } from "@/types";

interface ProductsTabProps {
  products: Product[];
  loading: boolean;
  onCreateProduct: (payload: Omit<Product, "id">) => Promise<void>;
  onUpdateProduct: (
    id: string,
    payload: Partial<Omit<Product, "id">>
  ) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

interface ProductFormState {
  name: string;
  price: string;
  description: string;
  image_url: string;
  is_available: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  price: "15000",
  description: "",
  image_url: BRAND_INFO.defaultProductImage,
  is_available: true,
};

export default function ProductsTab({
  products,
  loading,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
}: ProductsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      price: String(product.price),
      description: product.description || "",
      image_url: product.image_url || BRAND_INFO.defaultProductImage,
      is_available: product.is_available,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }

    setUploadingImage(true);
    setFormError(null);
    try {
      const { url } = await uploadProductImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal memproses foto produk."
      );
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    const numericPrice = parseInt(form.price.replace(/\D/g, ""), 10);

    if (!cleanName) {
      setFormError("Nama menu wajib diisi.");
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setFormError("Harga menu harus berupa angka valid.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: cleanName,
        price: numericPrice,
        description: form.description.trim(),
        image_url: form.image_url.trim() || BRAND_INFO.defaultProductImage,
        is_available: form.is_available,
        sort_order: editingProduct
          ? editingProduct.sort_order
          : products.length + 1,
      };

      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onCreateProduct(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan menu produk."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleAvailability = async (product: Product) => {
    setTogglingId(product.id);
    try {
      await onUpdateProduct(product.id, {
        is_available: !product.is_available,
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    setConfirmDelete(null);
    await onDeleteProduct(id);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E8C57B] bg-white/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[#421506]">
            Kelola Menu / Produk ({products.length})
          </h2>
          <p className="text-xs text-[#421506]/70">
            Perubahan menu, harga, foto, atau ketersediaan langsung tampil di
            halaman pembeli.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-4 py-2.5 text-xs font-extrabold text-[#FFE38E] shadow-sm transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Tambah Produk Baru
        </button>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E8C57B] bg-white/80 py-16 text-[#7A2408]">
          <Loader2 className="h-7 w-7 animate-spin" />
          <p className="mt-2 text-sm font-semibold">Memuat daftar produk...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#E8C57B] bg-white/70 py-14 text-center">
          <p className="font-display text-lg font-bold text-[#421506]">
            Belum ada produk di menu
          </p>
          <p className="mt-1 text-xs text-[#421506]/65">
            Klik tombol &quot;Tambah Produk Baru&quot; untuk menambahkan menu
            pertama.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-[#E8C57B] bg-white/95 shadow-xs"
            >
              <div className="relative aspect-[4/3] bg-[#F7E8C8]">
                <img
                  src={product.image_url || BRAND_INFO.defaultProductImage}
                  alt={product.name}
                  className={`h-full w-full object-cover ${
                    product.is_available ? "" : "grayscale-[50%] opacity-80"
                  }`}
                />
                <span
                  className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-xs ${
                    product.is_available
                      ? "bg-emerald-600 text-white"
                      : "bg-red-600 text-white"
                  }`}
                >
                  {product.is_available ? "Tersedia" : "Habis"}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-display text-lg font-bold text-[#421506]">
                  {product.name}
                </h3>
                <p className="mt-0.5 text-base font-extrabold text-[#9E340E]">
                  {formatRupiah(product.price)}
                </p>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#421506]/75">
                  {product.description || "Tanpa deskripsi."}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F7E8C8] pt-3">
                  <button
                    type="button"
                    disabled={togglingId === product.id}
                    onClick={() => handleQuickToggleAvailability(product)}
                    className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      product.is_available
                        ? "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {togglingId === product.id
                      ? "Menyimpan..."
                      : product.is_available
                        ? "Tandai Habis"
                        : "Tandai Tersedia"}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E8C57B] bg-[#FDF6E7] px-3 py-2 text-xs font-bold text-[#7A2408] hover:bg-[#F7E8C8]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(product)}
                    aria-label={`Hapus ${product.name}`}
                    className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#421506]/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E8C57B] bg-[#FDF6E7] shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-4 text-[#FFE38E]">
              <h3 className="font-display text-lg font-bold">
                {editingProduct ? "Edit Menu Produk" : "Tambah Produk Baru"}
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#FFE38E] hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {formError && (
                  <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                    {formError}
                  </div>
                )}

                {/* Image Preview & Upload / URL */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#421506]">
                    Foto Produk
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="h-24 w-32 shrink-0 overflow-hidden rounded-2xl border border-[#E8C57B] bg-[#F7E8C8]">
                      <img
                        src={form.image_url || BRAND_INFO.defaultProductImage}
                        alt="Preview produk"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#9E340E] px-3 py-2 text-xs font-extrabold text-[#FFE38E] transition hover:bg-[#7A2408]">
                        {uploadingImage ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Mengunggah...
                          </>
                        ) : (
                          <>
                            <Upload className="h-3.5 w-3.5" />
                            Upload Foto dari Perangkat
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                      <div className="relative">
                        <ImagePlus className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A2408]/60" />
                        <input
                          type="text"
                          value={form.image_url}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              image_url: e.target.value,
                            }))
                          }
                          placeholder="/produk-tahu-walik.jpg atau https://..."
                          className="w-full rounded-xl border border-[#E8C57B] bg-white py-2 pl-8 pr-3 text-xs text-[#421506] focus:border-[#9E340E] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nama */}
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#421506]">
                    Nama Menu <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Contoh: Paket Tahu Walik + Es Jeruk"
                    className="w-full rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm text-[#421506] focus:border-[#9E340E] focus:outline-none"
                  />
                </div>

                {/* Harga */}
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#421506]">
                    Harga (Rp) <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, price: e.target.value }))
                    }
                    placeholder="15000"
                    className="w-full rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#421506] focus:border-[#9E340E] focus:outline-none"
                  />
                </div>

                {/* Deskripsi */}
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#421506]">
                    Deskripsi
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Jelaskan isi paket atau keunggulan menu..."
                    className="w-full resize-none rounded-xl border border-[#E8C57B] bg-white px-3.5 py-2.5 text-sm text-[#421506] focus:border-[#9E340E] focus:outline-none"
                  />
                </div>

                {/* Status Ketersediaan */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#421506]">
                    Status Ketersediaan
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, is_available: true }))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2.5 text-xs font-extrabold transition ${
                        form.is_available
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-[#E8C57B] bg-white text-[#421506]"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      Tersedia
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, is_available: false }))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2.5 text-xs font-extrabold transition ${
                        !form.is_available
                          ? "border-red-600 bg-red-600 text-white"
                          : "border-[#E8C57B] bg-white text-[#421506]"
                      }`}
                    >
                      <X className="h-4 w-4" />
                      Habis
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#E8C57B] bg-[#F7E8C8]/90 px-5 py-3.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E8C57B] bg-white px-4 py-2.5 text-xs font-bold text-[#421506] hover:bg-[#F7E8C8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9E340E] to-[#7A2408] px-5 py-2.5 text-xs font-extrabold text-[#FFE38E] shadow-md hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : editingProduct ? (
                    "Simpan Perubahan"
                  ) : (
                    "Tambahkan Produk"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#421506]/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#E8C57B] bg-[#FDF6E7] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="font-display text-lg font-bold">
                Hapus Produk Ini?
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#421506]/85">
              Produk <strong>{confirmDelete.name}</strong> akan dihapus dari
              daftar menu dan tidak lagi tampil di halaman pembeli.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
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
