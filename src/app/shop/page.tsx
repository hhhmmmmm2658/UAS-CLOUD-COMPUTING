"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  CreditCard,
  Laptop,
  LogOut,
  MapPin,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { QrisCard } from "@/components/QrisCard";
import { ThemeToggle } from "@/components/ThemeToggle";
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

type PaymentCategory = "qris" | "ewallet" | "bank" | "cod";

const EWALLET_LIST = [
  { id: "DANA", name: "DANA", account: "0812-8800-9900" },
  { id: "GoPay", name: "GoPay", account: "0812-8800-9901" },
  { id: "OVO", name: "OVO", account: "0812-8800-9902" },
  { id: "ShopeePay", name: "ShopeePay", account: "0812-8800-9903" },
] as const;

const BANK_LIST = [
  { id: "BCA", name: "Bank BCA", va: "8801 0812 9900 123" },
  { id: "Mandiri", name: "Bank Mandiri", va: "8902 0812 9900 123" },
  { id: "BRI", name: "Bank BRI", va: "7701 0812 9900 123" },
  { id: "BNI", name: "Bank BNI", va: "9880 0812 9900 123" },
  { id: "BSI", name: "Bank BSI", va: "9001 0812 9900 123" },
] as const;

const QRIS_CHANNELS = [
  "QRIS Universal (Semua E-Wallet & Bank)",
  "QRIS via DANA",
  "QRIS via GoPay",
  "QRIS via BCA Mobile",
  "QRIS via Mandiri Livin'",
] as const;

export default function ShopPage() {
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("br-jkt");
  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [customerSession, setCustomerSession] = useState<boolean | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(
    null,
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [paymentCategory, setPaymentCategory] =
    useState<PaymentCategory>("qris");
  const [qrisChannel, setQrisChannel] = useState<string>(QRIS_CHANNELS[0]);
  const [selectedEwallet, setSelectedEwallet] = useState<string>(
    EWALLET_LIST[0].id,
  );
  const [ewalletUseQris, setEwalletUseQris] = useState(false);
  const [selectedBank, setSelectedBank] = useState<string>(BANK_LIST[0].id);
  const [bankUseQris, setBankUseQris] = useState(false);
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [authError, setAuthError] = useState("");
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
      throw new Error(data?.error || "Gagal memuat katalog laptop.");
    }
    return (await res.json()) as {
      products: ShopProduct[];
      categories: Category[];
      branches: Branch[];
      selectedBranchId: string;
    };
  }, [branchId, categoryId, search]);

  const refreshShop = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchShop();
      setLoadError("");
      setProducts(json.products);
      setCategories(json.categories);
      setBranches(json.branches);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal memuat katalog laptop.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchShop]);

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
            err instanceof Error ? err.message : "Gagal memuat katalog laptop.",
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

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          if (active) setCustomerSession(false);
          return;
        }
        if (!res.ok) {
          throw new Error("Gagal memeriksa sesi pelanggan.");
        }
        const data = (await res.json()) as { user: { role: string } };
        if (active) setCustomerSession(data.user.role === "customer");
      })
      .catch((error: unknown) => {
        if (active) {
          setCustomerSession(false);
          setAuthError(
            error instanceof Error
              ? error.message
              : "Gagal memeriksa sesi pelanggan.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedProduct) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedProduct(null);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedProduct]);

  function addToCart(product: ShopProduct) {
    if (product.availableStock <= 0) return;
    setSelectedProduct(null);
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

  async function handleCustomerLogout() {
    setAuthError("");
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        throw new Error("Gagal keluar dari akun pelanggan.");
      }
      setCustomerSession(false);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Gagal keluar dari akun.",
      );
    }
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
    setCart([]);
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, i) => sum + i.product.price * i.quantity,
    0,
  );
  const activeBranch = branches.find((b) => b.id === branchId);
  const availableSkuCount = products.filter((p) => p.availableStock > 0).length;

  const activeEwallet =
    EWALLET_LIST.find((w) => w.id === selectedEwallet) ?? EWALLET_LIST[0];
  const activeBank =
    BANK_LIST.find((b) => b.id === selectedBank) ?? BANK_LIST[0];

  const resolvedPaymentMethod =
    paymentCategory === "qris"
      ? qrisChannel
      : paymentCategory === "ewallet"
        ? ewalletUseQris
          ? `QRIS E-Wallet (${activeEwallet.name})`
          : `E-Wallet ${activeEwallet.name}`
        : paymentCategory === "bank"
          ? bankUseQris
            ? `QRIS ${activeBank.name}`
            : `Transfer ${activeBank.name} (VA)`
          : "COD (Bayar di Tempat)";

  const parsedPaidAmount = Number(paidAmountInput.replace(/\D/g, "")) || 0;
  const isCod = paymentCategory === "cod";

  function handleCopyCode(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    if (!isCod && parsedPaidAmount < cartTotal) {
      setCheckoutError(
        `Nominal pembayaran kurang. Masukkan minimal ${formatIdr(cartTotal)}.`,
      );
      return;
    }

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
          shippingAddress,
          paymentMethod: resolvedPaymentMethod,
          paidAmount: isCod ? undefined : parsedPaidAmount,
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
      setShippingAddress("");
      setPaidAmountInput("");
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

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[var(--bg-header)] border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shrink-0">
              <Laptop className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-[var(--text-main)] truncate">
                AuraTech Store
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                Toko Penjualan Laptop Resmi
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authError && (
              <span
                role="alert"
                className="text-xs text-red-600 dark:text-red-400 hidden sm:inline"
              >
                {authError}
              </span>
            )}

            <ThemeToggle />

            {customerSession ? (
              <button
                type="button"
                onClick={handleCustomerLogout}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:text-red-600 dark:hover:text-red-300 hover:border-red-300 dark:hover:border-red-500/30 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            ) : customerSession === false ? (
              <>
                <Link
                  href="/login/admin"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-blue-400"
                >
                  Login Admin
                </Link>
                <Link
                  href="/login/user"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-300 dark:hover:bg-blue-500/25"
                >
                  Login User
                </Link>
              </>
            ) : null}

            <button
              type="button"
              onClick={refreshShop}
              disabled={loading}
              className="p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              title="Refresh Katalog Laptop"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-white text-blue-700 dark:bg-[#0b1120] dark:text-blue-300 dark:border dark:border-blue-400/40 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Welcome & Branch Selector Banner */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-[var(--text-main)]">
                Toko Penjualan Laptop Resmi &mdash; PT AuraTech Commerce Indonesia
              </h1>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Khusus penjualan unit laptop resmi bergaransi. Pilih cabang
                pengiriman untuk cek ketersediaan unit secara real-time.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <div className="px-3 py-2 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Laptop Ready: </span>
                <span className="font-bold text-[var(--text-main)] tabular-nums">
                  {availableSkuCount} Model
                </span>
              </div>
              <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                <span>{activeBranch ? activeBranch.code : "Cloud Sync"}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-1.5 mr-1">
              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Cabang Pengiriman:
            </span>
            {branches.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleBranchSwitch(b.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  branchId === b.id
                    ? "bg-blue-600 border-blue-600 dark:bg-blue-500 dark:border-blue-500 text-white"
                    : "bg-[var(--bg-page)] border-[var(--border-subtle)] text-[var(--text-main)] hover:border-blue-400"
                }`}
              >
                {b.code} &bull; {b.city}
              </button>
            ))}
          </div>
        </div>

        {/* Category Showcase */}
        {categories.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-main)]">
                Kategori Laptop Unggulan
              </h2>
              {categoryId !== "all" && (
                <button
                  type="button"
                  onClick={() => setCategoryId("all")}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer"
                >
                  Tampilkan Semua Laptop
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setCategoryId("all")}
                className={`text-left rounded-xl p-3.5 bg-[var(--bg-surface)] border transition-all cursor-pointer flex items-center gap-3 shadow-xs ${
                  categoryId === "all"
                    ? "border-blue-500 ring-2 ring-blue-500/30"
                    : "border-[var(--border-subtle)] hover:border-blue-400/70"
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--text-main)] truncate">
                    Semua Laptop
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Semua seri laptop
                  </div>
                </div>
              </button>

              {categories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(selected ? "all" : cat.id)}
                    className={`text-left rounded-xl p-3.5 bg-[var(--bg-surface)] border transition-all cursor-pointer flex items-center gap-3 shadow-xs ${
                      selected
                        ? "border-blue-500 ring-2 ring-blue-500/30"
                        : "border-[var(--border-subtle)] hover:border-blue-400/70"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Laptop className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-main)] truncate">
                        {cat.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Klik untuk filter
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Search & Category Select */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari laptop ASUS, MacBook, Lenovo, Acer, HP, MSI..."
              className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
            />
          </div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
          >
            <option value="all">Semua Kategori Laptop</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Product Catalog Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-main)]">
              {categoryId === "all"
                ? "Katalog Laptop Resmi"
                : `Kategori — ${categories.find((c) => c.id === categoryId)?.name || "Laptop"}`}
            </h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {products.length} laptop ditampilkan
            </span>
          </div>

          {loading ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center text-sm text-[var(--text-muted)]">
              Memuat katalog laptop...
            </div>
          ) : loadError ? (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 p-6 text-center text-sm dark:text-red-300">
              Gagal memuat katalog: {loadError}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center text-sm text-[var(--text-muted)]">
              Tidak ada laptop yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => {
                const outOfStock = p.availableStock <= 0;
                const lowStock =
                  p.availableStock > 0 && p.availableStock <= p.minStockAlert;
                return (
                  <div
                    key={p.id}
                    className={`bg-[var(--bg-surface)] border rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors shadow-xs ${
                      outOfStock
                        ? "border-[var(--border-subtle)] opacity-65"
                        : "border-[var(--border-subtle)] hover:border-blue-500/70"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 truncate uppercase tracking-wide">
                          {p.brand} &bull; {p.categoryName}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 tabular-nums border ${
                            outOfStock
                              ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                              : lowStock
                                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                          }`}
                        >
                          {outOfStock
                            ? "Habis"
                            : `Stok ${activeBranch?.code || ""}: ${p.availableStock}`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedProduct(p)}
                        aria-label={`Lihat spesifikasi ${p.name}`}
                        className="group relative w-full aspect-[16/10] rounded-xl bg-slate-900 border border-[var(--border-subtle)] overflow-hidden block cursor-zoom-in"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-slate-950/85 border border-slate-700 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap">
                          Lihat Spesifikasi
                        </span>
                      </button>

                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-[var(--text-main)] leading-snug line-clamp-2">
                          {p.name}
                        </h3>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          {p.sku}
                        </div>
                        {p.specs && (
                          <p className="text-xs text-[var(--text-muted)] flex items-start gap-1.5 leading-relaxed line-clamp-2 pt-0.5">
                            <Cpu className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                            <span>{p.specs}</span>
                          </p>
                        )}
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          {p.warranty}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[10px] text-[var(--text-muted)] uppercase font-semibold">
                          Harga Resmi
                        </span>
                        <span className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatIdr(p.price)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(p)}
                        className={`w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                          outOfStock
                            ? "bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                            : "bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white cursor-pointer"
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        {outOfStock ? "Stok Habis" : "Beli Sekarang"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Tutup detail produk"
            onClick={() => setSelectedProduct(null)}
            className="absolute inset-0"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-detail-title"
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                  {selectedProduct.brand} &bull; {selectedProduct.sku}
                </p>
                <h2
                  id="product-detail-title"
                  className="text-base font-bold text-[var(--text-main)]"
                >
                  {selectedProduct.name}
                </h2>
              </div>
              <button
                type="button"
                autoFocus
                aria-label="Tutup detail produk"
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-5 p-5">
              <div className="relative min-h-60 rounded-xl overflow-hidden bg-slate-900 border border-[var(--border-subtle)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="inline-flex rounded-md bg-blue-50 border border-blue-200 text-blue-700 dark:bg-blue-500/15 dark:border-blue-500/30 px-2.5 py-1 text-xs font-semibold dark:text-blue-400">
                    {selectedProduct.categoryName}
                  </span>
                  <div className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      Spesifikasi Laptop
                    </p>
                    <p className="mt-1.5 text-xs leading-6 text-[var(--text-main)]">
                      {selectedProduct.specs || "Spesifikasi belum tersedia."}
                    </p>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    {selectedProduct.warranty}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Stok tersedia di cabang {activeBranch?.code}:{" "}
                    <strong className="text-[var(--text-main)] tabular-nums">
                      {selectedProduct.availableStock} unit
                    </strong>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatIdr(selectedProduct.price)}
                  </p>
                  <button
                    type="button"
                    disabled={selectedProduct.availableStock <= 0}
                    onClick={() => addToCart(selectedProduct)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Masukkan ke Keranjang
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Slide-over Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] h-full shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-main)]">
                    Keranjang &amp; Checkout
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Pengiriman dari {activeBranch?.name || activeBranch?.city}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {confirmedOrder ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                    <h3 className="text-base font-bold">
                      Pesanan Berhasil Dibuat!
                    </h3>
                  </div>
                  <div className="space-y-1.5 text-xs text-[var(--text-main)] leading-relaxed">
                    <p>
                      Nomor Order:{" "}
                      <strong className="font-mono text-blue-600 dark:text-blue-400">
                        {confirmedOrder.orderNumber}
                      </strong>
                    </p>
                    {confirmedOrder.paymentStatus && (
                      <p>
                        Status Pembayaran:{" "}
                        <span className="inline-block px-2 py-0.5 rounded font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          {confirmedOrder.paymentStatus}
                        </span>
                      </p>
                    )}
                    {confirmedOrder.paymentMethod && (
                      <p>
                        Metode Pembayaran:{" "}
                        <strong className="text-[var(--text-main)]">
                          {confirmedOrder.paymentMethod}
                        </strong>
                      </p>
                    )}
                    {typeof confirmedOrder.paidAmount === "number" && (
                      <p>
                        Nominal Dibayar:{" "}
                        <strong className="tabular-nums text-[var(--text-main)]">
                          {formatIdr(confirmedOrder.paidAmount)}
                        </strong>
                        {confirmedOrder.paidAmount >
                          confirmedOrder.totalAmount && (
                          <span className="text-[var(--text-muted)] ml-1.5">
                            (Kembalian:{" "}
                            {formatIdr(
                              confirmedOrder.paidAmount -
                                confirmedOrder.totalAmount,
                            )}
                            )
                          </span>
                        )}
                      </p>
                    )}
                    {confirmedOrder.shippingAddress && (
                      <p>
                        Alamat Pengiriman:{" "}
                        <span className="text-[var(--text-muted)]">
                          {confirmedOrder.shippingAddress}
                        </span>
                      </p>
                    )}
                    <p>
                      Total:{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatIdr(confirmedOrder.totalAmount)}
                      </strong>
                    </p>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Pesanan tersimpan dan stok cabang telah otomatis diperbarui.
                  </p>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-12 text-[var(--text-muted)] text-sm">
                  Keranjang masih kosong. Pilih laptop dari katalog.
                </div>
              ) : (
                <>
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-main)] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums mt-0.5">
                          {formatIdr(item.product.price)}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Maks {item.product.availableStock} unit
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, -1)}
                          className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold tabular-nums text-[var(--text-main)]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.id, 1)}
                          className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.product.id, -item.quantity)
                          }
                          className="w-7 h-7 rounded-lg text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-500/15 ml-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <form
                    id="checkout-form"
                    onSubmit={handleCheckout}
                    className="space-y-3.5 pt-4 border-t border-[var(--border-subtle)]"
                  >
                    {checkoutError && (
                      <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 px-3 py-2 text-xs dark:text-red-300">
                        {checkoutError}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[var(--text-muted)]">
                        Nama Lengkap Pembeli{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Contoh: Andi Wijaya"
                        className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[var(--text-muted)]">
                        No. WhatsApp (Opsional)
                      </label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0812xxxxxxxx"
                        className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[var(--text-muted)]">
                        Alamat Rumah / Pengiriman{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Tulis alamat lengkap: nama jalan, nomor rumah, RT/RW, kecamatan, kota, kode pos"
                        className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-2.5 pt-1">
                      <label className="block text-xs font-semibold text-[var(--text-main)]">
                        Metode Pembayaran{" "}
                        <span className="text-red-500">*</span>
                      </label>

                      {/* 4 Category Tabs: QRIS, E-Wallet, Transfer Bank, COD */}
                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: "qris", label: "QRIS", icon: QrCode },
                            { id: "ewallet", label: "E-Wallet", icon: Wallet },
                            { id: "bank", label: "Bank", icon: Building2 },
                            { id: "cod", label: "COD", icon: Banknote },
                          ] as const
                        ).map((cat) => {
                          const Icon = cat.icon;
                          const active = paymentCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setPaymentCategory(cat.id);
                                setCheckoutError("");
                              }}
                              className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                active
                                  ? "bg-blue-600 border-blue-600 text-white dark:bg-blue-500 dark:border-blue-500"
                                  : "bg-[var(--bg-page)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-blue-400"
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              <span>{cat.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* QRIS Tab */}
                      {paymentCategory === "qris" && (
                        <div className="rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 space-y-3">
                          <div className="space-y-1">
                            <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                              Pilih Kanal QRIS
                            </span>
                            <select
                              value={qrisChannel}
                              onChange={(e) => setQrisChannel(e.target.value)}
                              className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                            >
                              {QRIS_CHANNELS.map((ch) => (
                                <option key={ch} value={ch}>
                                  {ch}
                                </option>
                              ))}
                            </select>
                          </div>
                          <QrisCard
                            channelLabel={qrisChannel}
                            amount={cartTotal}
                            onSimulateScan={() =>
                              setPaidAmountInput(String(cartTotal))
                            }
                          />
                        </div>
                      )}

                      {/* E-Wallet Tab (with QRIS option inside E-Wallet) */}
                      {paymentCategory === "ewallet" && (
                        <div className="rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            {EWALLET_LIST.map((w) => {
                              const active = selectedEwallet === w.id;
                              return (
                                <button
                                  key={w.id}
                                  type="button"
                                  onClick={() => setSelectedEwallet(w.id)}
                                  className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? "bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                      : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-main)] hover:border-blue-400"
                                  }`}
                                >
                                  {w.name}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px]">
                            <button
                              type="button"
                              onClick={() => setEwalletUseQris(false)}
                              className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                                !ewalletUseQris
                                  ? "bg-blue-600 text-white dark:bg-blue-500"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              Nomor {activeEwallet.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEwalletUseQris(true)}
                              className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                                ewalletUseQris
                                  ? "bg-blue-600 text-white dark:bg-blue-500"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              QRIS {activeEwallet.name}
                            </button>
                          </div>

                          {ewalletUseQris ? (
                            <QrisCard
                              channelLabel={`QRIS ${activeEwallet.name}`}
                              amount={cartTotal}
                              onSimulateScan={() =>
                                setPaidAmountInput(String(cartTotal))
                              }
                            />
                          ) : (
                            <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2">
                              <div>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  Transfer ke {activeEwallet.name} AuraTech
                                </p>
                                <p className="text-sm font-mono font-bold text-[var(--text-main)]">
                                  {activeEwallet.account}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyCode(activeEwallet.account)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                              >
                                {copiedCode ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Transfer Bank Tab (with VA & QRIS M-Banking option) */}
                      {paymentCategory === "bank" && (
                        <div className="rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 space-y-3">
                          <div className="grid grid-cols-3 gap-1.5">
                            {BANK_LIST.map((b) => {
                              const active = selectedBank === b.id;
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => setSelectedBank(b.id)}
                                  className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? "bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                      : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-main)] hover:border-blue-400"
                                  }`}
                                >
                                  {b.id}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px]">
                            <button
                              type="button"
                              onClick={() => setBankUseQris(false)}
                              className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                                !bankUseQris
                                  ? "bg-blue-600 text-white dark:bg-blue-500"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              Virtual Account
                            </button>
                            <button
                              type="button"
                              onClick={() => setBankUseQris(true)}
                              className={`py-1.5 rounded-md font-semibold cursor-pointer ${
                                bankUseQris
                                  ? "bg-blue-600 text-white dark:bg-blue-500"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              QRIS {activeBank.id}
                            </button>
                          </div>

                          {bankUseQris ? (
                            <QrisCard
                              channelLabel={`QRIS ${activeBank.name}`}
                              amount={cartTotal}
                              onSimulateScan={() =>
                                setPaidAmountInput(String(cartTotal))
                              }
                            />
                          ) : (
                            <div className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  No. Virtual Account {activeBank.name}
                                </p>
                                <p className="text-sm font-mono font-bold text-[var(--text-main)] truncate">
                                  {activeBank.va}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyCode(activeBank.va)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer shrink-0"
                              >
                                {copiedCode ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin VA</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* COD Tab */}
                      {paymentCategory === "cod" && (
                        <div className="rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)] leading-relaxed">
                          <strong className="text-[var(--text-main)] block mb-0.5">
                            Bayar di Tempat (COD)
                          </strong>
                          Pembayaran tunai atau QRIS langsung ke kurir resmi
                          AuraTech saat unit laptop tiba di alamat rumah Anda.
                        </div>
                      )}

                      {/* Editable Payment Amount Input (for non-COD) */}
                      {!isCod && (
                        <div className="rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="paid-amount-input"
                              className="text-xs font-semibold text-[var(--text-main)] flex items-center gap-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Ketik Nominal Pembayaran (Rp)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setPaidAmountInput(String(cartTotal))
                              }
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer"
                            >
                              Isi Nominal Pas
                            </button>
                          </div>
                          <input
                            id="paid-amount-input"
                            type="number"
                            min={1}
                            required
                            value={paidAmountInput}
                            onChange={(e) => setPaidAmountInput(e.target.value)}
                            placeholder={`Ketik ${cartTotal}`}
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-sm font-bold tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                          />
                          {!paidAmountInput ? (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              Masukkan nominal bayar minimal{" "}
                              <strong className="text-[var(--text-main)]">
                                {formatIdr(cartTotal)}
                              </strong>
                            </p>
                          ) : parsedPaidAmount < cartTotal ? (
                            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                              Nominal masih kurang{" "}
                              {formatIdr(cartTotal - parsedPaidAmount)}
                            </p>
                          ) : parsedPaidAmount === cartTotal ? (
                            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Nominal pas! Siap melakukan pembayaran via{" "}
                              {resolvedPaymentMethod}.
                            </p>
                          ) : (
                            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Nominal valid &bull; Kembalian:{" "}
                              {formatIdr(parsedPaidAmount - cartTotal)}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && !confirmedOrder && (
              <div className="p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-header)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-muted)]">
                    Total Pembayaran
                  </span>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatIdr(cartTotal)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting
                    ? "Memproses Order ke Cloud..."
                    : isCod
                      ? `Buat Pesanan COD (${formatIdr(cartTotal)})`
                      : `Bayar & Buat Pesanan (${formatIdr(cartTotal)})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
