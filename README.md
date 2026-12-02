# AuraTech Laptop Store & Cloud Ops — PT AuraTech Commerce Indonesia

Prototipe **Toko Penjualan Laptop Multi-Cabang & Centralized Cloud Operations Command Center** untuk Tugas Akhir Cloud Computing.

## Fitur Utama
- **Etalase Toko Laptop Publik (`/shop`):** Katalog laptop (Gaming, Ultrabook, Bisnis, Periferal) dengan filter cabang pengiriman (Jakarta, Bandung, Surabaya, Medan), stok real-time per cabang, keranjang belanja, dan checkout langsung yang memotong stok di Cloud DB.
- **IAM & RBAC (`/login`):** `Super Admin (CEO)`, `Manager Cabang`, dan `Staff Operasional` dengan autentikasi cookie HMAC-SHA256.
- **Dashboard Analitik Real-Time (`/dashboard`):** KPI omzet valid, grafik tren penjualan 14 hari, perbandingan omzet 4 cabang, kanal omnichannel, dan alert stok kritis.
- **CRUD Katalog Laptop + Cloud Object Storage (`/products`):** Manajemen SKU, brand, spesifikasi, garansi, dan upload foto unit.
- **Stok & Mutasi Cabang + Audit Log (`/inventory`):** Mutasi `IN`, `OUT`, `ADJUST` per cabang beserta riwayat audit otomatis.
- **Transaksi & Order (`/orders`):** Pembuatan order otomatis potong stok, update status (otomatis kembalikan stok jika `Batal`), dan upload bukti resi.
- **Cabang & Gudang (`/branches`), Laporan & Export CSV/PDF (`/reports`), dan IAM Users (`/users`).**

## Akun Demo (1-Klik Login di `/login`)
- **CEO / Super Admin:** `ceo@auracommerce.id` / `admin123`
- **Manager Cabang Jakarta:** `jakarta@auracommerce.id` / `manager123`
- **Staff Cabang Bandung:** `staff@auracommerce.id` / `staff123`

## Cara Menjalankan Lokal (Zero-Config)
```bash
npm install
npm run dev
```
Buka `http://localhost:3000` (otomatis menuju etalase `/shop`, klik **Portal Admin / Cloud Ops** untuk masuk ke dashboard).

## Cara Deploy ke Vercel + Supabase
1. Buat project di Supabase → jalankan [`supabase/schema.sql`](./supabase/schema.sql) di **SQL Editor**.
2. Buat bucket Storage bernama `auracloud-assets` (set **Public bucket**).
3. Push repo ini ke GitHub → Import ke Vercel.
4. Isi Environment Variables di Vercel (lihat [`.env.example`](./.env.example)): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `SESSION_SECRET`.
5. Klik **Deploy** — aplikasi otomatis menggunakan Supabase PostgreSQL & Supabase Storage!
