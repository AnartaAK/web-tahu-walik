# Tahu Walik (@tahuwaliku) — Aplikasi Web Pre-Order KWU

Aplikasi web pemesanan makanan Pre-Order untuk usaha mahasiswa KWU **Tahu Walik (@tahuwaliku)** di **Telkom University Jakarta - Kampus Minangkabau (C)**, dibangun dengan **Next.js (App Router)**, **Tailwind CSS**, dan **Supabase** agar siap di-deploy ke **Vercel**.

## Fitur Utama

### Halaman Pembeli (`/`)
- Tanpa login — pembeli langsung memilih menu dan melakukan kustomisasi.
- Kustomisasi lengkap: jumlah porsi, pilihan **Rasa Multi-Select / Mix Rasa** (`Bojot`, `Balado`, `BBQ`, `Jagung Bakar` — bisa pilih 1 atau lebih sekaligus), **Level Pedas** (`Level 1–3` +Rp0, `Level 4–5` +Rp1.000/porsi otomatis), dan **Daun Jeruk** (`Pakai` / `Tanpa`).
- **Preview Interaktif 3D 360°** di Hero dan modal kustomisasi (drag mouse / sentuhan jari untuk memutar kotak Tahu Walik 360°, serta sudah mendukung penggantian ke file `.glb` asli lewat `DEFAULT_GLB_MODEL_URL` di `src/components/buyer/TahuWalik3DViewer.tsx`).
- Floating Cart & Keranjang Drawer dengan fitur ubah/hapus item.
- Modal **Detail Pesanan** (Nama, No. WA, Hari Pengambilan fixed `Kamis`, Catatan opsional, badge metode bayar **QRIS**).
- Modal **Pembayaran QRIS Dinamis** dengan ID Pesanan unik (`TW-YYYYMMDD-XXXX`), QR Code otomatis berisi nominal total pesanan (tanpa payment gateway) + tombol **Download QRIS**, **countdown timer 24 jam**, dan tombol **"Kirim Bukti Pembayaran via WhatsApp"** terformat ke Anarta (`+62 812-8239-7512`).

### Halaman Admin (`/admin-tahuwalik`)
- Akses langsung lewat URL `/admin-tahuwalik` (tidak ada tautan menuju admin dari halaman pembeli).
- **Tab Kelola Pesanan**:
  - Export **Excel (`.xlsx`)** dan **PDF (`.pdf`)** lengkap seluruh rekap pesanan.
  - Deteksi otomatis status **`DIBATALKAN (Expired)`** jika `UNPAID` melewati batas 24 jam.
  - Ubah status pesanan (`PENDING`, `CONFIRMED`, `SELESAI`, `DIBATALKAN`), verifikasi pembayaran (`UNPAID` ↔ `PAID · terverifikasi`), dan hapus pesanan dengan konfirmasi.
- **Tab Kelola Menu / Produk**:
  - Tambah, edit, ubah ketersediaan (`Tersedia` / `Habis`), upload foto / URL gambar, dan hapus produk (perubahan langsung muncul di `/`).

---

## Panduan Setup & Deploy

### 1. Setup Database Supabase
1. Buka [supabase.com](https://supabase.com) dan buat Project baru (pilih Region terdekat, misal Singapore).
2. Di dashboard Supabase, buka menu **SQL Editor** → klik **New query**.
3. Copy seluruh isi file `schema.sql` di root proyek ini, paste ke SQL Editor, lalu klik **Run**.
4. Tabel `products` (termasuk 3 produk awal), tabel `orders`, RLS policies, dan bucket `product-images` otomatis terbuat.

### 2. Mengisi `.env.local` (Lokal)
1. Buka Supabase Dashboard → **Project Settings** → **API** (atau **Data API** / **API Keys**).
2. Salin **Project URL** dan **anon / public key**.
3. Duplikasi `.env.local.example` menjadi `.env.local`, lalu isi:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://kodeprojectkamu.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
4. Jalankan secara lokal:
   ```bash
   npm install
   npm run dev
   ```
5. Buka `http://localhost:3000` (Pembeli) dan `http://localhost:3000/admin-tahuwalik` (Admin).

### 3. Deploy ke Vercel
1. Push repository ini ke GitHub.
2. Buka [vercel.com](https://vercel.com) → **Add New Project** → pilih repository GitHub Tahu Walik.
3. Pada bagian **Environment Variables**, tambahkan 2 variabel berikut:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy** dan tunggu proses build selesai. Aplikasi siap digunakan!
