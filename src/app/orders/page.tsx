"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CloudUpload,
  Eye,
  Plus,
  Search,
  Trash2,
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
      title="Transaksi & Order Omnichannel"
      subtitle="Pencatatan order otomatis memotong stok cabang secara transaksional (anti-overselling)"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari No. Order atau pelanggan..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {user?.role === "super_admin" && (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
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
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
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
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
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
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
            Buat Order Baru
          </button>
        </div>

        {/* Orders Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">No. Order</th>
                  <th className="px-5 py-3.5">Pelanggan</th>
                  <th className="px-5 py-3.5">Cabang &amp; Kanal</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat transaksi...
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Belum ada order yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                        {o.orderNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {o.customerName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {o.items.length} item produk
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded mr-1.5">
                          {o.branchCode}
                        </span>
                        <span className="text-xs text-slate-600">
                          {o.channel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {formatIdr(o.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleStatusChange(
                              o.id,
                              e.target.value as OrderStatus,
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${ORDER_STATUS_CLASSES[o.status]}`}
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(o.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setDetailOrder(o)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                            title="Lihat Detail Order"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {user?.role === "super_admin" && (
                            <button
                              onClick={() => handleDeleteOrder(o)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Hapus Order"
                            >
                              <Trash2 className="h-4 w-4" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Buat Transaksi Order Baru
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateOrder}
              className="p-6 space-y-4 overflow-y-auto"
            >
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cabang Pemroses
                  </label>
                  <select
                    value={formBranchId}
                    disabled={user?.role !== "super_admin"}
                    onChange={(e) => setFormBranchId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.code} — {b.city}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pelanggan
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Nadia Pratama"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kanal Penjualan
                  </label>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(e.target.value as OrderChannel)
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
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
                  <label className="text-xs font-semibold text-slate-700">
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
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    + Tambah Baris
                  </button>
                </div>

                {items.map((row, idx) => {
                  const avail = getStockQty(formBranchId, row.productId);
                  return (
                    <div
                      key={idx}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5"
                    >
                      <select
                        value={row.productId}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].productId = e.target.value;
                          setItems(next);
                        }}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        {products.map((p) => {
                          const s = getStockQty(formBranchId, p.id);
                          return (
                            <option key={p.id} value={p.id}>
                              {p.name} ({formatIdr(p.price)}) — Stok: {s}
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
                        className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-center"
                      />
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setItems(items.filter((_, i) => i !== idx))
                          }
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Optional Receipt Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bukti Pembayaran / Resi (Opsional — Cloud Object Storage)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 cursor-pointer">
                    <CloudUpload className="h-4 w-4" />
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
                    <span className="text-xs text-emerald-600 font-medium">
                      ✓ Tersimpan di Cloud Storage
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div>
                  <span className="text-xs text-slate-500">Total Tagihan:</span>
                  <p className="text-lg font-bold text-indigo-700">
                    {formatIdr(computedTotal)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingReceipt}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-mono">
                  {detailOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailOrder.branchName} • {detailOrder.channel}
                </p>
              </div>
              <button
                onClick={() => setDetailOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Pelanggan</span>
                <span className="font-semibold text-slate-900">
                  {detailOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Diinput oleh</span>
                <span className="text-slate-700">
                  {detailOrder.createdByName}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Rincian Produk
                </p>
                {detailOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                  >
                    <span>
                      <strong>{item.quantity}x</strong> {item.productName}{" "}
                      <span className="text-slate-400">({item.sku})</span>
                    </span>
                    <span className="font-semibold">
                      {formatIdr(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              {detailOrder.receiptImageUrl && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Bukti Resi (Cloud Object Storage)
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detailOrder.receiptImageUrl}
                    alt="Bukti Resi"
                    className="max-h-48 rounded-xl border border-slate-200 object-contain"
                  />
                </div>
              )}

              <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                <span className="font-semibold text-slate-700">Total</span>
                <span className="text-lg font-bold text-indigo-700">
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
