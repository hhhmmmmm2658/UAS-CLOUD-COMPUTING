"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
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
    setNote("Restock dari gudang pusat");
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
      subtitle="Sinkronisasi inventori real-time seluruh cabang beserta audit trail mutasi stok"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk, SKU, atau cabang..."
              className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user?.role === "super_admin" && (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              >
                <option value="all">Semua Cabang</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} &mdash; {b.name}
                  </option>
                ))}
              </select>
            )}

            <label className="inline-flex items-center gap-2 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-main)] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyLow}
                onChange={(e) => setOnlyLow(e.target.checked)}
                className="accent-blue-500"
              />
              <span>Hanya Stok Kritis</span>
            </label>
          </div>
        </div>

        {/* Stock Table */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-medium">Cabang</th>
                  <th className="py-3 px-3 font-medium">Produk &amp; SKU</th>
                  <th className="py-3 px-3 font-medium text-center">
                    Stok Saat Ini
                  </th>
                  <th className="py-3 px-3 font-medium text-center">Status</th>
                  <th className="py-3 px-3 font-medium">Terakhir Update</th>
                  {canAdjust && (
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)] text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Memuat stok cabang...
                    </td>
                  </tr>
                ) : stocks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-xs text-[var(--text-muted)]"
                    >
                      Tidak ada data stok sesuai filter.
                    </td>
                  </tr>
                ) : (
                  stocks.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-md">
                          {s.branchCode}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-xs text-[var(--text-main)]">
                          {s.productName}
                        </div>
                        <div className="text-xs font-mono text-[var(--text-muted)]">
                          {s.sku}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-bold tabular-nums text-[var(--text-main)]">
                        {s.quantity} unit
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {s.isLow ? (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30">
                            Kritis (min {s.minStockAlert})
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                            Aman
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs font-mono text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateTime(s.updatedAt)}
                      </td>
                      {canAdjust && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(s)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                          >
                            +/- Stok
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
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="text-sm font-semibold text-[var(--text-main)]">
              Riwayat Mutasi Stok Real-Time
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Audit trail lengkap setiap penambahan (IN), keluar (OUT), dan
              stock opname (ADJUST)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-medium">Waktu</th>
                  <th className="py-3 px-3 font-medium">Cabang</th>
                  <th className="py-3 px-3 font-medium">Produk</th>
                  <th className="py-3 px-3 font-medium text-center">Tipe</th>
                  <th className="py-3 px-3 font-medium text-right">
                    Perubahan
                  </th>
                  <th className="py-3 px-4 font-medium">
                    Keterangan &amp; Pelaku
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-row)] text-xs">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[var(--text-muted)] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-blue-600 dark:text-blue-400">
                      {log.branchCode}
                    </td>
                    <td className="py-3 px-3 font-medium text-[var(--text-main)]">
                      {log.productName}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-md font-mono font-semibold border ${
                          log.changeType === "IN"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                            : log.changeType === "OUT"
                              ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                              : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
                        }`}
                      >
                        {log.changeType}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${
                        log.quantityChange >= 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {log.quantityChange >= 0
                        ? `+${log.quantityChange}`
                        : log.quantityChange}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-muted)]">
                      {log.note}{" "}
                      <span className="text-[var(--text-muted)]">({log.userName})</span>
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[var(--text-main)]">
                  Mutasi Stok ({adjustTarget.branchCode})
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {adjustTarget.sku} &mdash; {adjustTarget.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="p-5 space-y-4">
              {error && (
                <div className="rounded-lg px-3 py-2 text-xs bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs">
                <span className="text-[var(--text-muted)]">
                  Stok di {adjustTarget.branchName}
                </span>
                <span className="font-bold text-sm tabular-nums text-[var(--text-main)]">
                  {adjustTarget.quantity} unit
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChangeType("IN");
                    setNote("Restock dari gudang pusat");
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    changeType === "IN"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/40"
                      : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  + Restock (IN)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChangeType("OUT");
                    setNote("Penjualan batch / keluar");
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    changeType === "OUT"
                      ? "bg-red-50 text-red-700 border-red-300 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/40"
                      : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  - Keluar (OUT)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChangeType("ADJUST");
                    setNote("Penyesuaian stock opname");
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    changeType === "ADJUST"
                      ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/40"
                      : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  }`}
                >
                  Opname
                </button>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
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
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm tabular-nums text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Catatan Audit
                </label>
                <input
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Kiriman restock dari gudang pusat"
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Memproses..." : "Konfirmasi Mutasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
