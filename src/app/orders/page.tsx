"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  formatDateTime,
  formatIdr,
  ORDER_STATUS_CLASSES,
} from "@/lib/format";
import type {
  Branch,
  BranchStock,
  Order,
  OrderChannel,
  OrderStatus,
  Product,
  PublicUser,
} from "@/lib/types";

interface OrderRow extends Order {
  branchName: string;
  branchCode: string;
}

const CHANNELS: OrderChannel[] = ["Website", "Shopee", "Tokopedia", "Offline"];
const STATUSES: OrderStatus[] = [
  "Pending",
  "Diproses",
  "Dikirim",
  "Selesai",
  "Batal",
];

export default function OrdersPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [branchStocks, setBranchStocks] = useState<BranchStock[]>([]);

  const [branchId, setBranchId] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<OrderRow | null>(null);

  const [formBranchId, setFormBranchId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [channel, setChannel] = useState<OrderChannel>("Website");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [items, setItems] = useState<Array<{ productId: string; quantity: number }>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (branchId !== "all") params.set("branchId", branchId);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (channelFilter !== "all") params.set("channel", channelFilter);
    if (search.trim()) params.set("search", search.trim());

    const res = await fetch(`/api/orders?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      orders: OrderRow[];
      branches: Branch[];
      products: Product[];
      branchStocks: BranchStock[];
    };
  }, [branchId, statusFilter, channelFilter, search]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchOrders();
      if (json) {
        setOrders(json.orders);
        setBranches(json.branches);
        setProducts(json.products);
        setBranchStocks(json.branchStocks);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchOrders]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchOrders()
      .then((json) => {
        if (active && json) {
          setOrders(json.orders);
          setBranches(json.branches);
          setProducts(json.products);
          setBranchStocks(json.branchStocks);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, fetchOrders]);

  function getStockQty(targetBranchId: string, productId: string): number {
    return (
      branchStocks.find(
        (s) => s.branchId === targetBranchId && s.productId === productId,
      )?.quantity ?? 0
    );
  }

  function openCreateModal() {
    const defaultBranch =
      user?.role !== "super_admin" && user?.branchId
        ? user.branchId
        : branches[0]?.id || "br-jkt";
    setFormBranchId(defaultBranch);
    setCustomerName("");
    setChannel("Website");
    setReceiptUrl("");
    setItems([{ productId: products[0]?.id || "", quantity: 1 }]);
    setError("");
    setCreateOpen(true);
  }

  async function handleUploadReceipt(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "receipts");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error || "Gagal unggah bukti resi.");
        return;
      }
      setReceiptUrl(data.url);
    } finally {
      setUploadingReceipt(false);
    }
  }

  async function handleCreateOrder(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: formBranchId,
          customerName,
          channel,
          receiptImageUrl: receiptUrl,
          items,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan transaksi.");
        return;
      }
      setCreateOpen(false);
      await loadOrders();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadOrders();
    } else {
      const data = (await res.json()) as { error?: string };
      alert(data.error || "Gagal mengubah status.");
    }
  }

  async function handleDeleteOrder(o: OrderRow) {
    if (!confirm(`Hapus riwayat order ${o.orderNumber}?`)) return;
    const res = await fetch(`/api/orders/${o.id}`, { method: "DELETE" });
    if (res.ok) await loadOrders();
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const computedTotal = items.reduce((sum, row) => {
    const p = productMap.get(row.productId);
    return sum + (p ? p.price * (Number(row.quantity) || 0) : 0);
  }, 0);

  return (
    <AppShell
      title="Pesanan & Order Omnichannel"
      subtitle="Transaksi pembelian laptop yang otomatis memotong stok cabang secara transaksional"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Order atau pelanggan..."
                className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              />
            </div>

            {user?.role === "super_admin" && (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              >
                <option value="all">Semua Cabang</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code}
                  </option>
                ))}
              </select>
            )}

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
            >
              <option value="all">Semua Kanal</option>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
            >
              <option value="all">Semua Status</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Order Baru</span>
          </button>
        </div>

        {/* Orders Table */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-medium">Order</th>
                  <th className="py-3 px-3 font-medium">Pelanggan</th>
                  <th className="py-3 px-3 font-medium">Cabang &amp; Kanal</th>
                  <th className="py-3 px-3 font-medium text-right">Total</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium">Waktu</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)] text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Memuat transaksi...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Belum ada order yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr
                      key={o.id}
                      className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold whitespace-nowrap">
                        {o.orderNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-xs text-[var(--text-main)]">
                          {o.customerName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {o.items.length} item produk
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div>
                          <span className="font-mono text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] px-2 py-0.5 rounded mr-1.5">
                            {o.branchCode}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            {o.channel}
                          </span>
                        </div>
                        {o.paymentMethod && (
                          <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium mt-1">
                            {o.paymentMethod}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatIdr(o.totalAmount)}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleStatusChange(
                              o.id,
                              e.target.value as OrderStatus,
                            )
                          }
                          className={`rounded-md border px-2 py-1 text-xs font-semibold cursor-pointer bg-[var(--bg-page)] ${ORDER_STATUS_CLASSES[o.status]}`}
                        >
                          {STATUSES.map((st) => (
                            <option
                              key={st}
                              value={st}
                              className="bg-[var(--bg-page)] text-[var(--text-main)]"
                            >
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 text-xs font-mono text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateTime(o.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(o)}
                            className="p-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                            title="Lihat Detail Order"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {user?.role === "super_admin" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(o)}
                              className="p-1.5 rounded-md bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                              title="Hapus Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-main)]">
                Buat Transaksi Order Baru
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateOrder}
              className="p-5 space-y-4 overflow-y-auto"
            >
              {error && (
                <div className="rounded-lg px-3 py-2 text-xs bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Cabang Pemroses
                  </label>
                  <select
                    value={formBranchId}
                    disabled={user?.role !== "super_admin"}
                    onChange={(e) => setFormBranchId(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] disabled:opacity-60 focus:outline-none focus:border-blue-500"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.code} &mdash; {b.city}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Nama Pelanggan
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Nadia Pratama"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Kanal Penjualan
                  </label>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as OrderChannel)
                    }
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  >
                    {CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Order Items */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[var(--text-muted)]">
                    Item Produk (Otomatis Cek &amp; Potong Stok Cabang)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([
                        ...items,
                        { productId: products[0]?.id || "", quantity: 1 },
                      ])
                    }
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                  >
                    + Tambah Baris
                  </button>
                </div>

                {items.map((row, idx) => {
                  const avail = getStockQty(formBranchId, row.productId);
                  return (
                    <div
                      key={idx}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] p-2.5"
                    >
                      <select
                        value={row.productId}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].productId = e.target.value;
                          setItems(next);
                        }}
                        className="flex-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      >
                        {products.map((p) => {
                          const s = getStockQty(formBranchId, p.id);
                          return (
                            <option key={p.id} value={p.id}>
                              {p.name} ({formatIdr(p.price)}) &mdash; Stok: {s}
                            </option>
                          );
                        })}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={Math.max(avail, 1)}
                        value={row.quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].quantity = Number(e.target.value);
                          setItems(next);
                        }}
                        className="w-20 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-sm text-center tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                      />
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setItems(items.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Optional Receipt Upload */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Bukti Pembayaran / Resi (Opsional &mdash; Cloud Object Storage)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-lg border border-dashed border-blue-300 bg-blue-50 px-4 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploadingReceipt
                      ? "Mengunggah..."
                      : receiptUrl
                        ? "Ganti File Resi"
                        : "Upload Foto Resi"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadReceipt}
                      className="hidden"
                    />
                  </label>
                  {receiptUrl && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      Tersimpan di Cloud Storage
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                <div>
                  <span className="text-xs text-[var(--text-muted)]">Total Tagihan:</span>
                  <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatIdr(computedTotal)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingReceipt}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Memproses..." : "Simpan & Potong Stok"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Order Modal */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-blue-600 dark:text-blue-400 font-mono">
                  {detailOrder.orderNumber}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {detailOrder.branchName} &bull; {detailOrder.channel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Pelanggan</span>
                <span className="font-semibold text-[var(--text-main)]">
                  {detailOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Diinput oleh</span>
                <span className="text-[var(--text-main)]">
                  {detailOrder.createdByName}
                </span>
              </div>
              {detailOrder.paymentMethod && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">
                    Metode Pembayaran
                  </span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {detailOrder.paymentMethod}
                    {detailOrder.paymentStatus
                      ? ` (${detailOrder.paymentStatus})`
                      : ""}
                  </span>
                </div>
              )}
              {typeof detailOrder.paidAmount === "number" && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">
                    Nominal Dibayar
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--text-main)]">
                    {formatIdr(detailOrder.paidAmount)}
                  </span>
                </div>
              )}
              {detailOrder.shippingAddress && (
                <div className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] p-3 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Alamat Pengiriman
                  </p>
                  <p className="text-xs text-[var(--text-main)] leading-relaxed">
                    {detailOrder.shippingAddress}
                  </p>
                </div>
              )}

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Rincian Produk
                </p>
                {detailOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs py-1.5 border-b border-[var(--border-row)] last:border-0"
                  >
                    <span className="text-[var(--text-main)]">
                      <strong className="text-blue-600 dark:text-blue-400">{item.quantity}x</strong>{" "}
                      {item.productName}{" "}
                      <span className="font-mono text-[var(--text-muted)]">
                        ({item.sku})
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatIdr(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              {detailOrder.receiptImageUrl && (
                <div className="border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                    Bukti Resi (Cloud Object Storage)
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detailOrder.receiptImageUrl}
                    alt="Bukti Resi"
                    className="max-h-48 rounded-lg border border-[var(--border-subtle)] object-contain bg-[var(--bg-page)]"
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-[var(--border-subtle)]">
                <span className="font-semibold text-[var(--text-muted)]">Total</span>
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatIdr(detailOrder.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
