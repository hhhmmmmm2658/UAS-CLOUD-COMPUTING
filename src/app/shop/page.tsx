"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Laptop,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { formatIdr } from "@/lib/format";
import type { Branch, Category, Order, Product } from "@/lib/types";

interface ShopProduct extends Product {
  categoryName: string;
  availableStock: number;
}

interface CartItem {
  product: ShopProduct;
  quantity: number;
}

export default function ShopPage() {
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("br-jkt");
  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const fetchShop = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("branchId", branchId);
    if (categoryId !== "all") params.set("categoryId", categoryId);
    if (search.trim()) params.set("search", search.trim());

    const res = await fetch(`/api/shop?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      throw new Error(data?.error || "Gagal memuat katalog toko.");
    }
    return (await res.json()) as {
      products: ShopProduct[];
      categories: Category[];
      branches: Branch[];
      selectedBranchId: string;
    };
  }, [branchId, categoryId, search]);

  useEffect(() => {
    let active = true;
    fetchShop()
      .then((json) => {
        if (active && json) {
          setLoadError("");
          setProducts(json.products);
          setCategories(json.categories);
          setBranches(json.branches);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Gagal memuat katalog toko.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchShop]);

  function addToCart(product: ShopProduct) {
    if (product.availableStock <= 0) return;
    setConfirmedOrder(null);
    setCheckoutError("");
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + 1, product.availableStock);
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: nextQty } : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateCartQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = Math.min(
            item.quantity + delta,
            item.product.availableStock,
          );
          return { ...item, quantity: next };
        })
        .filter((item) => item.quantity > 0),
    );
  }

  function handleBranchSwitch(nextBranchId: string) {
    setBranchId(nextBranchId);
    // Clear cart when switching fulfillment branch so branch stock stays accurate
    setCart([]);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setCheckoutError("");
    try {
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          customerName,
          phone,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setCheckoutError(data.error || "Checkout gagal.");
        return;
      }
      setConfirmedOrder(data.order);
      setCart([]);
      setCustomerName("");
      setPhone("");
      const refreshed = await fetchShop();
      setProducts(refreshed.products);
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : "Gagal memproses pesanan Anda.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, i) => sum + i.product.price * i.quantity,
    0,
  );
  const activeBranch = branches.find((b) => b.id === branchId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Laptop className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                AuraTech Store
              </span>
              <span className="hidden sm:inline-block ml-2 text-xs text-slate-400">
                Official Multi-Branch Laptop Retail
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login/admin"
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
            >
              Login Admin
            </Link>
            <Link
              href="/login/user"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              Login User
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Real-Time Cloud Stock Sync • Anti-Overselling
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Toko Laptop Resmi dengan Stok Terpusat di 4 Kota Besar.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Pilih cabang pengiriman terdekat untuk melihat ketersediaan unit
              secara langsung. Setiap transaksi langsung memperbarui stok gudang
              pusat di Cloud.
            </p>
          </div>

          {/* Branch Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-sky-400" />
              Pilih Cabang Pengiriman:
            </p>
            <div className="flex flex-wrap gap-2">
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => handleBranchSwitch(b.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all cursor-pointer ${
                    branchId === b.id
                      ? "bg-sky-500 border-sky-400 text-slate-950 shadow-lg shadow-sky-500/20"
                      : "bg-white/5 border-white/15 text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {b.code} • {b.city}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Controls & Grid */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCategoryId("all")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                categoryId === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              Semua Unit
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryId(cat.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold border cursor-pointer ${
                  categoryId === cat.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ASUS, MacBook, RTX..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-slate-400">
            Memuat katalog laptop...
          </div>
        ) : loadError ? (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-center text-sm text-rose-700">
            Gagal memuat katalog: {loadError}
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center text-slate-400">
            Tidak ada unit yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.map((p) => {
              const outOfStock = p.availableStock <= 0;
              const lowStock =
                p.availableStock > 0 && p.availableStock <= p.minStockAlert;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between hover:border-indigo-300 transition-colors"
                >
                  <div>
                    <div className="relative bg-slate-950 aspect-[14/10] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-lg bg-slate-900/80 backdrop-blur-xs text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                        {p.brand}
                      </span>
                      <span
                        className={`absolute top-3 right-3 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          outOfStock
                            ? "bg-rose-600 text-white"
                            : lowStock
                              ? "bg-amber-400 text-slate-950"
                              : "bg-emerald-500 text-white"
                        }`}
                      >
                        {outOfStock
                          ? "Stok Habis"
                          : `Stok ${activeBranch?.code || ""}: ${p.availableStock}`}
                      </span>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <span className="inline-block text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                        {p.categoryName}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {p.name}
                      </h3>
                      {p.specs && (
                        <p className="text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed">
                          <Cpu className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{p.specs}</span>
                        </p>
                      )}
                      <p className="text-[11px] text-emerald-700 flex items-center gap-1.5 font-medium">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                        {p.warranty}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-semibold">
                        Harga Resmi
                      </p>
                      <p className="text-base font-bold text-slate-900">
                        {formatIdr(p.price)}
                      </p>
                    </div>
                    <button
                      disabled={outOfStock}
                      onClick={() => addToCart(p)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Beli
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Slide-over Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Keranjang Belanja
                </h2>
                <p className="text-xs text-slate-500">
                  Pengiriman dari {activeBranch?.name}
                </p>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {confirmedOrder ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                    <h3 className="text-base font-bold">
                      Pesanan Berhasil Dibuat!
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Nomor Order:{" "}
                    <strong className="font-mono">
                      {confirmedOrder.orderNumber}
                    </strong>
                    <br />
                    Total:{" "}
                    <strong>{formatIdr(confirmedOrder.totalAmount)}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Stok cabang telah otomatis terpotong di Cloud Database. Anda
                    dapat melihat order ini langsung di{" "}
                    <Link
                      href="/orders"
                      className="font-semibold text-indigo-600 underline"
                    >
                      Dashboard Admin → Transaksi
                    </Link>
                    .
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  Keranjang masih kosong. Pilih laptop dari katalog.
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-indigo-600 font-semibold">
                          {formatIdr(item.product.price)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Maks {item.product.availableStock} unit
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => updateCartQty(item.product.id, -1)}
                          className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQty(item.product.id, 1)}
                          className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() =>
                            updateCartQty(item.product.id, -item.quantity)
                          }
                          className="h-7 w-7 rounded-lg text-rose-600 flex items-center justify-center hover:bg-rose-50 ml-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <form
                    id="checkout-form"
                    onSubmit={handleCheckout}
                    className="space-y-3 pt-4 border-t border-slate-200"
                  >
                    {checkoutError && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                        {checkoutError}
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Lengkap Pembeli
                      </label>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Contoh: Andi Wijaya"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        No. WhatsApp (Opsional)
                      </label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0812-xxxx-xxxx"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && !confirmedOrder && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Total Bayar</span>
                  <span className="text-lg font-bold text-indigo-700">
                    {formatIdr(cartTotal)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 py-3 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? "Memproses Order ke Cloud..."
                    : "Checkout Sekarang"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
