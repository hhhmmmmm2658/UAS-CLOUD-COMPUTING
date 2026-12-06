"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatIdr } from "@/lib/format";
import type { Branch, Category, Product, PublicUser } from "@/lib/types";

interface ProductRow extends Product {
  categoryName: string;
  totalStock: number;
  branchStocks: Array<{ branchId: string; quantity: number }>;
}

export default function ProductsPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [sku, setSku] = useState("");
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [specs, setSpecs] = useState("");
  const [warranty, setWarranty] = useState("2 Tahun Resmi");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [minStockAlert, setMinStockAlert] = useState("5");
  const [stockBranchId, setStockBranchId] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadBucketInfo, setUploadBucketInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const canManage =
    user?.role === "super_admin" || user?.role === "branch_manager";
  const canDelete = user?.role === "super_admin";

  const fetchProducts = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (categoryId !== "all") params.set("categoryId", categoryId);
    const res = await fetch(`/api/products?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      products: ProductRow[];
      categories: Category[];
      branches: Branch[];
    };
  }, [search, categoryId]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchProducts();
      if (json) {
        setProducts(json.products);
        setCategories(json.categories);
        setBranches(json.branches);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchProducts()
      .then((json) => {
        if (active && json) {
          setProducts(json.products);
          setCategories(json.categories);
          setBranches(json.branches);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, fetchProducts]);

  function openCreate() {
    setEditing(null);
    setSku("");
    setBrand("");
    setName("");
    setSpecs("");
    setWarranty("2 Tahun Resmi");
    setFormCategoryId(categories[0]?.id || "cat-gaming");
    setPrice("");
    setMinStockAlert("5");
    setImageUrl("");
    setStockBranchId(user?.branchId || branches[0]?.id || "");
    setStockQuantity("0");
    setUploadBucketInfo("");
    setError("");
    setModalOpen(true);
  }

  function openEdit(p: ProductRow) {
    setEditing(p);
    setSku(p.sku);
    setBrand(p.brand);
    setName(p.name);
    setSpecs(p.specs);
    setWarranty(p.warranty);
    setFormCategoryId(p.categoryId);
    setPrice(String(p.price));
    setMinStockAlert(String(p.minStockAlert));
    setImageUrl(p.imageUrl);
    const defaultBranchId = user?.branchId || branches[0]?.id || "";
    setStockBranchId(defaultBranchId);
    setStockQuantity(
      String(
        p.branchStocks.find((stock) => stock.branchId === defaultBranchId)
          ?.quantity ?? 0,
      ),
    );
    setUploadBucketInfo("");
    setError("");
    setModalOpen(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "products");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await res.json()) as {
        url?: string;
        bucket?: string;
        key?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setError(data.error || "Upload gambar gagal.");
        return;
      }
      setImageUrl(data.url);
      setUploadBucketInfo(`Tersimpan di ${data.bucket}/${data.key}`);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, string | number> = {
        sku,
        brand,
        name,
        specs,
        warranty,
        categoryId: formCategoryId,
        price: Number(price),
        minStockAlert: Number(minStockAlert),
        imageUrl,
      };
      if (
        editing &&
        stockBranchId &&
        Number(stockQuantity) !==
          (editing.branchStocks.find(
            (stock) => stock.branchId === stockBranchId,
          )?.quantity ?? 0)
      ) {
        payload.stockBranchId = stockBranchId;
        payload.stockQuantity = Number(stockQuantity);
      }
      const url = editing ? `/api/products/${editing.id}` : "/api/products";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan produk.");
        return;
      }
      setModalOpen(false);
      await loadProducts();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: ProductRow) {
    if (!confirm(`Hapus unit "${p.name}" (${p.sku}) dari katalog pusat?`)) {
      return;
    }
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      await loadProducts();
    }
  }

  return (
    <AppShell
      title="Manajemen Produk & Katalog"
      subtitle="CRUD katalog laptop, spesifikasi resmi, Cloud Object Storage, dan total stok"
      onUserLoaded={(u) => setUser(u)}
    >
      <div className="space-y-4">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari laptop, brand, spek, atau SKU..."
                className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {canManage && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Produk</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span>Menampilkan {products.length} unit katalog laptop</span>
            <span
              className={`px-2 py-0.5 rounded-md font-medium border ${
                canDelete
                  ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30"
                  : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
              }`}
            >
              {canDelete
                ? "Role Super Admin: Akses penuh (termasuk Hapus Produk)"
                : "Role Cabang: Hapus permanen dikunci (RBAC aktif)"}
            </span>
          </div>
        </div>

        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-medium">Produk &amp; SKU</th>
                  <th className="py-3 px-3 font-medium">Kategori</th>
                  <th className="py-3 px-3 font-medium text-right">
                    Harga Resmi
                  </th>
                  <th className="py-3 px-3 font-medium text-center">
                    Total Stok
                  </th>
                  <th className="py-3 px-3 font-medium">Garansi</th>
                  {canManage && (
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)] text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Memuat katalog laptop...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Tidak ada produk yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[var(--border-subtle)] bg-[var(--bg-page)] shrink-0"
                          />
                          <div className="min-w-0 max-w-xs">
                            <div className="font-semibold text-sm text-[var(--text-main)] truncate">
                              {p.name}
                            </div>
                            <div className="text-xs font-mono text-[var(--text-muted)] truncate">
                              {p.sku} &bull; {p.brand}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs font-medium text-[var(--text-main)] whitespace-nowrap">
                        {p.categoryName}
                      </td>
                      <td className="py-3 px-3 text-right text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatIdr(p.price)}
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium border tabular-nums ${
                            p.totalStock <= 0
                              ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                              : p.totalStock <= p.minStockAlert
                                ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                          }`}
                        >
                          {p.totalStock} unit
                        </span>
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {p.warranty}
                      </td>
                      {canManage && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={!canDelete}
                              onClick={() => handleDelete(p)}
                              title={
                                canDelete
                                  ? "Hapus produk"
                                  : "Hanya Super Admin yang dapat menghapus produk"
                              }
                              className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                                canDelete
                                  ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30 hover:bg-red-500/25 cursor-pointer"
                                  : "border-[var(--border-subtle)] text-[var(--text-main)]0 opacity-45 cursor-not-allowed"
                              }`}
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">
                  {editing ? "Edit Unit Laptop / Produk" : "Tambah Produk Baru"}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Data tersimpan ke database cloud &amp; foto ke Object Storage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 space-y-4 overflow-y-auto"
            >
              {error && (
                <div className="rounded-lg px-3 py-2 text-xs bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300">
                  {error}
                </div>
              )}

              {/* Cloud Object Storage Upload */}
              <div className="flex items-center gap-4 p-3 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-14 h-14 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-main)]0 shrink-0">
                    <Upload className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-main)]">
                    <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Foto Produk (Cloud Object Storage)</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="block w-full text-xs text-[var(--text-muted)] file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-[var(--bg-elevated)] file:text-[var(--text-main)] cursor-pointer"
                  />
                  {uploadBucketInfo && (
                    <p className="text-xs font-mono truncate text-emerald-600 dark:text-emerald-400">
                      {uploadBucketInfo}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    SKU Unit
                  </label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="LPT-ASUS-009"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm font-mono uppercase text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Brand
                  </label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="ASUS ROG / Apple / Lenovo"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Nama Model Laptop
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ASUS Zenbook 14 OLED"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Kategori
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Spesifikasi Ringkas (CPU / GPU / RAM / SSD / Layar)
                </label>
                <input
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  placeholder='Intel Core Ultra 7 • 16GB RAM • 1TB SSD • 14" OLED'
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Harga Resmi (Rp)
                  </label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="15999000"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Min. Alert
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Garansi
                  </label>
                  <input
                    value={warranty}
                    onChange={(e) => setWarranty(e.target.value)}
                    placeholder="2 Tahun Resmi"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {editing && (
                <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text-main)]">
                      Stok Unit per Cabang
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      Atur jumlah akhir stok. Perubahan tercatat di audit mutasi
                      stok.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[var(--text-muted)]">
                        Cabang
                      </label>
                      <select
                        required
                        value={stockBranchId}
                        onChange={(event) => {
                          const nextBranchId = event.target.value;
                          setStockBranchId(nextBranchId);
                          setStockQuantity(
                            String(
                              editing.branchStocks.find(
                                (stock) => stock.branchId === nextBranchId,
                              )?.quantity ?? 0,
                            ),
                          );
                        }}
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      >
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.code} &mdash; {branch.city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[var(--text-muted)]">
                        Jumlah Stok Akhir
                      </label>
                      <input
                        required
                        type="number"
                        min={0}
                        step={1}
                        value={stockQuantity}
                        onChange={(event) =>
                          setStockQuantity(event.target.value)
                        }
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
