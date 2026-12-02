"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  History,
  Search,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatDateTime } from "@/lib/format";
import type { Branch, PublicUser, StockChangeType } from "@/lib/types";

interface StockRow {
  id: string;
  branchId: string;
  branchCode: string;
  branchName: string;
  productId: string;
  sku: string;
  productName: string;
  categoryName: string;
  imageUrl: string;
  quantity: number;
  minStockAlert: number;
  isLow: boolean;
  updatedAt: string;
}

interface LogRow {
  id: string;
  branchCode: string;
  branchName: string;
  productName: string;
  sku: string;
  userName: string;
  changeType: StockChangeType;
  quantityChange: number;
  note: string;
  createdAt: string;
}

export default function InventoryPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [stocks, setStocks] = useState<StockRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("all");
  const [search, setSearch] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [loading, setLoading] = useState(true);

  const [adjustTarget, setAdjustTarget] = useState<StockRow | null>(null);
  const [changeType, setChangeType] = useState<StockChangeType>("IN");
  const [quantity, setQuantity] = useState("10");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const canAdjust =
    user?.role === "super_admin" || user?.role === "branch_manager";

  const fetchInventory = useCallback(async () => {
    const params = new URLSearchParams();
    if (branchId !== "all") params.set("branchId", branchId);
    if (search.trim()) params.set("search", search.trim());
    if (onlyLow) params.set("onlyLow", "true");
    const res = await fetch(`/api/inventory?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      stocks: StockRow[];
      logs: LogRow[];
      branches: Branch[];
    };
  }, [branchId, search, onlyLow]);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchInventory();
      if (json) {
        setStocks(json.stocks);
        setLogs(json.logs);
        setBranches(json.branches);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchInventory]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchInventory()
      .then((json) => {
        if (active && json) {
          setStocks(json.stocks);
          setLogs(json.logs);
          setBranches(json.branches);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, fetchInventory]);

  function openAdjustModal(row: StockRow) {
    setAdjustTarget(row);
    setChangeType("IN");
    setQuantity("15");
    setNote("");
    setError("");
  }

  async function handleAdjustSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: adjustTarget.branchId,
          productId: adjustTarget.productId,
          changeType,
          quantity: Number(quantity),
          note: note.trim() || `Mutasi ${changeType} oleh ${user?.fullName}`,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal memperbarui stok.");
        return;
      }
      setAdjustTarget(null);
      await loadInventory();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Stok & Mutasi Cabang"
      subtitle="Sinkronisasi inventori real-time 4 gudang beserta Audit Log perubahan stok"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk, SKU, atau cabang..."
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
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            )}

            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyLow}
                onChange={(e) => setOnlyLow(e.target.checked)}
                className="rounded text-indigo-600"
              />
              Hanya Stok Kritis
            </label>
          </div>
        </div>

        {/* Stock Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Cabang</th>
                  <th className="px-5 py-3.5">Produk</th>
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Stok Saat Ini</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Terakhir Update</th>
                  {canAdjust && <th className="px-5 py-3.5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Memuat stok cabang...
                    </td>
                  </tr>
                ) : stocks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Tidak ada data stok sesuai filter.
                    </td>
                  </tr>
                ) : (
                  stocks.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-1 rounded">
                          {s.branchCode}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {s.productName}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        {s.sku}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {s.quantity} unit
                      </td>
                      <td className="px-5 py-3.5">
                        {s.isLow ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 text-xs font-semibold text-rose-700">
                            <AlertTriangle className="h-3 w-3" />
                            KRITIS (min {s.minStockAlert})
                          </span>
                        ) : (
                          <span className="inline-flex rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                            AMAN
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDateTime(s.updatedAt)}
                      </td>
                      {canAdjust && (
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => openAdjustModal(s)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 cursor-pointer"
                          >
                            <ArrowDownUp className="h-3.5 w-3.5" />
                            Mutasi Stok
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Trail */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Audit Log Mutasi Stok Real-Time
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-5 py-3">Cabang</th>
                  <th className="px-5 py-3">Produk</th>
                  <th className="px-5 py-3">Tipe</th>
                  <th className="px-5 py-3">Perubahan</th>
                  <th className="px-5 py-3">Keterangan &amp; Pelaku</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-slate-700">
                      {log.branchCode}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {log.productName}
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                        {log.changeType}
                      </span>
                    </td>
                    <td
                      className={`px-5 py-3 font-mono font-bold ${
                        log.quantityChange >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      {log.quantityChange >= 0
                        ? `+${log.quantityChange}`
                        : log.quantityChange}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {log.note}{" "}
                      <span className="text-slate-400">({log.userName})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Mutasi Stok ({adjustTarget.branchCode})
              </h3>
              <button
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-sm font-bold text-slate-900">
                  {adjustTarget.productName}
                </p>
                <p className="text-xs text-slate-500">
                  {adjustTarget.branchName} • Stok saat ini:{" "}
                  <strong className="text-slate-900">
                    {adjustTarget.quantity} unit
                  </strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Mutasi
                </label>
                <select
                  value={changeType}
                  onChange={(e) =>
                    setChangeType(e.target.value as StockChangeType)
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="IN">IN — Barang Masuk / Restock (+)</option>
                  <option value="OUT">OUT — Barang Keluar Manual (-)</option>
                  <option value="ADJUST">
                    ADJUST — Stock Opname (Set Nilai Baru)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {changeType === "ADJUST"
                    ? "Jumlah Stok Fisik Baru"
                    : "Jumlah Unit"}
                </label>
                <input
                  required
                  type="number"
                  min={changeType === "ADJUST" ? 0 : 1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Audit
                </label>
                <input
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Kiriman restock dari gudang pusat"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Simpan Mutasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
