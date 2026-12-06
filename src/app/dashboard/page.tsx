"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Download,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  formatDateTime,
  formatIdr,
  formatShortIdr,
  ORDER_STATUS_CLASSES,
} from "@/lib/format";
import type { Branch, OrderStatus, PublicUser } from "@/lib/types";

interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrdersCount: number;
    activeOrdersCount: number;
    lowStockCount: number;
    totalProducts: number;
    totalBranches: number;
    topProduct: { name: string; qty: number; revenue: number } | null;
  };
  dailyTrend: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  branchComparison: Array<{
    branchId: string;
    code: string;
    name: string;
    city: string;
    revenue: number;
    ordersCount: number;
    totalUnits: number;
  }>;
  channelCounts: Array<{
    channel: string;
    count: number;
    revenue: number;
  }>;
  lowStocks: Array<{
    id: string;
    branchCode: string;
    branchName: string;
    sku: string;
    productName: string;
    quantity: number;
    minStockAlert: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    branchCode: string;
    channel: string;
    status: OrderStatus;
    totalAmount: number;
    createdAt: string;
  }>;
  recentLogs: Array<{
    id: string;
    branchCode: string;
    productName: string;
    userName: string;
    changeType: "IN" | "OUT" | "ADJUST";
    quantityChange: number;
    note: string;
    createdAt: string;
  }>;
  branches: Branch[];
}

const BRANCH_BAR_CLASSES = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
];

export default function DashboardPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [branchId, setBranchId] = useState<string>("all");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const fetchDashboard = useCallback(async (selectedBranch: string) => {
    const qs =
      selectedBranch !== "all"
        ? `?branchId=${encodeURIComponent(selectedBranch)}`
        : "";
    const res = await fetch(`/api/dashboard${qs}`, { cache: "no-store" });
    if (res.ok) {
      return (await res.json()) as DashboardData;
    }
    return null;
  }, []);

  const loadDashboard = useCallback(
    async (selectedBranch: string) => {
      setLoading(true);
      try {
        const json = await fetchDashboard(selectedBranch);
        if (json) setData(json);
      } finally {
        setLoading(false);
      }
    },
    [fetchDashboard],
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchDashboard(branchId)
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, branchId, fetchDashboard]);

  const maxDailyRev = Math.max(
    ...(data?.dailyTrend.map((d) => d.revenue) ?? [1]),
    1,
  );
  const maxBranchRev = Math.max(
    ...(data?.branchComparison.map((b) => b.revenue) ?? [1]),
    1,
  );

  return (
    <AppShell
      title="Dashboard Analitik"
      subtitle="Monitoring penjualan laptop, stok multi-cabang, dan metrik omnichannel PT AuraTech Commerce Indonesia"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Filter & Refresh Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Cakupan Cabang:
            </span>
            {user?.role === "super_admin" ? (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              >
                <option value="all">Semua Cabang</option>
                {data?.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} &mdash; {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30">
                Cabang Terkunci Sesuai IAM
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Laporan</span>
            </Link>
            <button
              type="button"
              onClick={() => loadDashboard(branchId)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>Sinkronkan</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Total Omzet Valid
              </span>
              <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                Omzet
              </span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-[var(--text-main)]">
              {data ? formatIdr(data.kpis.totalRevenue) : "—"}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Dari {data?.kpis.totalOrdersCount ?? 0} order valid tercatat
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Order Berjalan
              </span>
              <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30">
                Aktif
              </span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-[var(--text-main)]">
              {data ? data.kpis.activeOrdersCount : "—"}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Pending, Diproses, atau Dikirim
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Laptop Terlaris
              </span>
              <span className="text-xs px-2 py-0.5 rounded-md font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                Top SKU
              </span>
            </div>
            <div className="text-base font-bold text-[var(--text-main)] truncate pt-1">
              {data?.kpis.topProduct?.name || "Belum ada penjualan"}
            </div>
            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {data?.kpis.topProduct
                ? `${data.kpis.topProduct.qty} unit • ${formatShortIdr(data.kpis.topProduct.revenue)}`
                : "0 unit terjual"}
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Stok Menipis / Habis
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-md font-medium border ${
                  (data?.kpis.lowStockCount ?? 0) > 0
                    ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                }`}
              >
                Alert
              </span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-[var(--text-main)]">
              {data ? data.kpis.lowStockCount : "—"} SKU
            </div>
            <Link
              href="/inventory"
              className="inline-block text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Lihat detail stok kritis &rarr;
            </Link>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 14-day Revenue Bar Chart */}
          <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-main)]">
                  Tren Penjualan 14 Hari Terakhir
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Arahkan kursor ke batang grafik untuk melihat omzet harian
                </p>
              </div>
              {hoveredDay !== null && data?.dailyTrend[hoveredDay] && (
                <div className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-main)] tabular-nums">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {data.dailyTrend[hoveredDay].label}:
                  </span>{" "}
                  {formatIdr(data.dailyTrend[hoveredDay].revenue)} (
                  {data.dailyTrend[hoveredDay].orders} order)
                </div>
              )}
            </div>

            <div className="h-52 flex items-end gap-1.5 sm:gap-2 pt-4 border-b border-[var(--border-subtle)] pb-2">
              {data?.dailyTrend.map((day, idx) => {
                const heightPct = Math.max(
                  Math.round((day.revenue / maxDailyRev) * 100),
                  day.revenue > 0 ? 10 : 3,
                );
                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(idx)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                  >
                    <div className="w-full flex items-end justify-center h-full">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[32px] rounded-t-md transition-all ${
                          day.revenue > 0
                            ? "bg-blue-500 group-hover:bg-blue-400"
                            : "bg-[var(--bg-page)]"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>{data?.dailyTrend[0]?.label}</span>
              <span>{data?.dailyTrend[6]?.label}</span>
              <span>{data?.dailyTrend[13]?.label}</span>
            </div>
          </div>

          {/* Branch Performance + Channels */}
          <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-5">
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-main)]">
                  Distribusi Omzet &amp; Stok per Cabang
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Agregasi real-time dari cabang aktif
                </p>
              </div>
              <div className="space-y-3">
                {data?.branchComparison.map((b, idx) => {
                  const widthPct = Math.max(
                    Math.round((b.revenue / maxBranchRev) * 100),
                    b.revenue > 0 ? 8 : 2,
                  );
                  const barClass =
                    BRANCH_BAR_CLASSES[idx % BRANCH_BAR_CLASSES.length];
                  return (
                    <div key={b.branchId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-main)]">
                          {b.code}{" "}
                          <span className="text-[var(--text-muted)]">({b.city})</span>
                        </span>
                        <span className="font-mono tabular-nums text-[var(--text-muted)]">
                          {formatShortIdr(b.revenue)} &bull; {b.totalUnits} unit
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[var(--bg-page)] overflow-hidden">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
                Kanal Omnichannel
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {data?.channelCounts.map((ch) => (
                  <div
                    key={ch.channel}
                    className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] p-2.5"
                  >
                    <p className="text-xs font-semibold text-[var(--text-main)]">
                      {ch.channel}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {ch.count} order &bull; {formatShortIdr(ch.revenue)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Low Stock Alerts + Recent Orders & Stock Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Orders */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-main)]">
                  Transaksi Order Terbaru
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Order terbaru yang memotong stok cabang
                </p>
              </div>
              <Link
                href="/orders"
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Lihat semua
              </Link>
            </div>
            <div className="space-y-2.5">
              {data?.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-3 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {o.orderNumber}
                      </span>
                      <span className="text-[10px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] px-1.5 py-0.5 rounded">
                        {o.branchCode}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {o.channel}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {o.customerName} &bull; {formatDateTime(o.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatIdr(o.totalAmount)}
                    </p>
                    <span
                      className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${ORDER_STATUS_CLASSES[o.status]}`}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Low Stock & Audit Trail */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-main)]">
                    Peringatan Stok Menipis
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Stok di bawah batas minimum cabang
                  </p>
                </div>
                <Link
                  href="/inventory"
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Restock cabang
                </Link>
              </div>
              {data?.lowStocks.length === 0 ? (
                <div className="p-4 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs text-center text-[var(--text-muted)]">
                  Semua stok laptop di cabang dalam kondisi aman.
                </div>
              ) : (
                <div className="space-y-2">
                  {data?.lowStocks.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {item.branchCode} &bull; SKU {item.sku}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30 shrink-0 tabular-nums">
                        Sisa {item.quantity} (Min {item.minStockAlert})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Aktivitas Mutasi Stok Terakhir
              </h3>
              <div className="space-y-2">
                {data?.recentLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--border-row)] last:border-0"
                  >
                    <div className="min-w-0 pr-3">
                      <span className="font-semibold text-[var(--text-main)]">
                        [{log.branchCode}] {log.productName}
                      </span>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {log.note} &bull; {log.userName}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono font-semibold border shrink-0 tabular-nums ${
                        log.quantityChange >= 0
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                          : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                      }`}
                    >
                      {log.quantityChange >= 0
                        ? `+${log.quantityChange}`
                        : log.quantityChange}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
