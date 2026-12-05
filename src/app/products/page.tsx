"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CloudUpload,
  Edit3,
  Plus,
  Search,
  Trash2,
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
      title="Katalog Laptop & Periferal"
      subtitle="Master SKU terpusat beserta spesifikasi, garansi resmi, dan foto aset Cloud Object Storage"
      onUserLoaded={(u) => setUser(u)}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari laptop, brand, spek, atau SKU..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {canManage && (
            <button
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              Tambah Laptop / Unit
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Unit &amp; Spesifikasi</th>
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Harga Resmi</th>
                  <th className="px-5 py-3.5">Total Stok</th>
                  <th className="px-5 py-3.5">Garansi</th>
                  {canManage && <th className="px-5 py-3.5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat katalog laptop...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Tidak ada unit yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-12 w-14 rounded-xl object-cover border border-slate-200 bg-slate-900 shrink-0"
                          />
                          <div className="min-w-0 max-w-xs">
                            <p className="font-semibold text-slate-900 truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {p.brand} • {p.specs || "Spesifikasi standar"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {p.sku}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {p.categoryName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {formatIdr(p.price)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="font-semibold text-indigo-700">
                          {p.totalStock} unit
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {p.warranty}
                      </td>
                      {canManage && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => openEdit(p)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                              title="Edit Unit"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            {canDelete && (
                              <button
                                onClick={() => handleDelete(p)}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                title="Hapus Unit"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? "Edit Unit Laptop / Produk" : "Tambah Unit Baru"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4 overflow-y-auto"
            >
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU Unit
                  </label>
                  <input
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="LPT-ASUS-009"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand
                  </label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="ASUS ROG / Apple / Lenovo"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Model
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ASUS Zenbook 14 OLED"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Spesifikasi Ringkas (CPU / GPU / RAM / SSD / Layar)
                </label>
                <input
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  placeholder='Intel Core Ultra 7 • 16GB RAM • 1TB SSD • 14" OLED'
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Resmi (IDR)
                  </label>
                  <input
                    required
                    type="number"
                    min={1000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="15999000"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Min. Alert Stok
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Garansi
                  </label>
                  <input
                    value={warranty}
                    onChange={(e) => setWarranty(e.target.value)}
                    placeholder="2 Tahun Resmi"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {editing && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">
                      Stok Unit per Cabang
                    </h4>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      Atur jumlah akhir stok. Perubahan akan tercatat di audit
                      mutasi stok.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      >
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.code} — {branch.city}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Jumlah stok akhir (unit)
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
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Foto Produk (Cloud Object Storage)
                </label>
                <div className="flex items-center gap-3">
                  {imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="h-14 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-3 text-xs font-medium text-indigo-700 hover:bg-indigo-50 cursor-pointer">
                    <CloudUpload className="h-4 w-4" />
                    {uploading
                      ? "Mengunggah ke Object Storage..."
                      : "Pilih Foto Laptop (JPG/PNG/WebP)"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploadBucketInfo && (
                  <p className="text-[11px] text-emerald-600 mt-1 font-mono">
                    ✓ {uploadBucketInfo}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Simpan Unit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
