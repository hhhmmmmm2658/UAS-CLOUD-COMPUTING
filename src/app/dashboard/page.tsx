"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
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
      title="Dashboard Analitik Cloud"
      subtitle="Ringkasan performa penjualan, stok real-time, dan metrik omnichannel PT Aura Commerce Indonesia"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Filter & Refresh Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <span className="text-sm font-medium text-slate-700">
              Cakupan Cabang:
            </span>
            {user?.role === "super_admin" ? (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">Semua Cabang (4 Gudang)</option>
                {data?.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-700">
                Cabang Terkunci Sesuai IAM
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/reports"
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
            >
              Export Laporan Instan
            </Link>
            <button
              onClick={() => loadDashboard(branchId)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Sinkronkan
            </button>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Omzet Valid
              </span>
              <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3">
              {data ? formatIdr(data.kpis.totalRevenue) : "—"}
            </p>
            <p className="text-xs text-emerald-600 font-medium mt-1">
              Real-time dari {data?.kpis.totalOrdersCount ?? 0} order valid
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Order Berjalan
              </span>
              <div className="h-9 w-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ShoppingBag className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3">
              {data ? data.kpis.activeOrdersCount : "—"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Pending, Diproses, atau Dikirim
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Produk Terlaris
              </span>
              <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <PackageCheck className="h-4 w-4" />
              </div>
            </div>
            <p className="text-base font-bold text-slate-900 mt-3 truncate">
              {data?.kpis.topProduct?.name || "Belum ada penjualan"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {data?.kpis.topProduct
                ? `${data.kpis.topProduct.qty} unit • ${formatShortIdr(data.kpis.topProduct.revenue)}`
                : "0 unit terjual"}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Alert Stok Kritis
              </span>
              <div
                className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                  (data?.kpis.lowStockCount ?? 0) > 0
                    ? "bg-rose-50 text-rose-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}
              >
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-3">
              {data ? data.kpis.lowStockCount : "—"} SKU
            </p>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 mt-1"
            >
              Lihat detail stok kritis
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 14-day Revenue Bar Chart */}
          <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tren Penjualan 14 Hari Terakhir
                </h2>
                <p className="text-xs text-slate-500">
                  Arahkan kursor ke batang grafik untuk melihat omzet harian
                </p>
              </div>
              {hoveredDay !== null && data?.dailyTrend[hoveredDay] && (
                <div className="rounded-xl bg-slate-900 text-white px-3 py-1.5 text-xs">
                  <span className="font-semibold">
                    {data.dailyTrend[hoveredDay].label}:
                  </span>{" "}
                  {formatIdr(data.dailyTrend[hoveredDay].revenue)} (
                  {data.dailyTrend[hoveredDay].orders} order)
                </div>
              )}
            </div>

            <div className="h-56 flex items-end gap-1.5 sm:gap-2.5 pt-6 border-b border-slate-200 pb-2">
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
                        className={`w-full max-w-[34px] rounded-t-lg transition-all ${
                          day.revenue > 0
                            ? "bg-gradient-to-t from-indigo-600 to-sky-400 group-hover:from-indigo-700 group-hover:to-sky-500"
                            : "bg-slate-100"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2">
              <span>{data?.dailyTrend[0]?.label}</span>
              <span>{data?.dailyTrend[6]?.label}</span>
              <span>{data?.dailyTrend[13]?.label}</span>
            </div>
          </div>

          {/* Branch Performance + Channels */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Performa per Cabang
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Kontribusi omzet &amp; total stok gudang
              </p>
              <div className="space-y-3.5">
                {data?.branchComparison.map((b) => {
                  const widthPct = Math.max(
                    Math.round((b.revenue / maxBranchRev) * 100),
                    b.revenue > 0 ? 8 : 2,
                  );
                  return (
                    <div key={b.branchId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {b.code}{" "}
                          <span className="font-normal text-slate-500">
                            ({b.city})
                          </span>
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatShortIdr(b.revenue)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${widthPct}%` }}
                          className="h-full rounded-full bg-indigo-600"
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{b.ordersCount} order</span>
                        <span>{b.totalUnits} unit stok</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Kanal Omnichannel
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {data?.channelCounts.map((ch) => (
                  <div
                    key={ch.channel}
                    className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5"
                  >
                    <p className="text-xs font-semibold text-slate-800">
                      {ch.channel}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {ch.count} order • {formatShortIdr(ch.revenue)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Low Stock Alerts + Recent Orders & Stock Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                Order Terbaru
              </h2>
              <Link
                href="/orders"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Kelola Semua →
              </Link>
            </div>
            <div className="space-y-3">
              {data?.recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-900">
                        {o.orderNumber}
                      </span>
                      <span className="text-[10px] font-semibold bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded">
                        {o.branchCode}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {o.channel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {o.customerName} • {formatDateTime(o.createdAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-900">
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
          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Peringatan Stok Kritis
                </h2>
                <Link
                  href="/inventory"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Restock Cabang →
                </Link>
              </div>
              {data?.lowStocks.length === 0 ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                  Semua stok produk di cabang berada di atas batas minimum aman.
                </p>
              ) : (
                <div className="space-y-2">
                  {data?.lowStocks.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl bg-rose-50/70 border border-rose-200/80 px-3.5 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.branchCode} • SKU {item.sku}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-rose-700 shrink-0">
                        Sisa {item.quantity} / min {item.minStockAlert}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Audit Log Mutasi Stok Terbaru
              </h3>
              <div className="space-y-2">
                {data?.recentLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                  >
                    <div className="min-w-0 pr-3">
                      <span className="font-semibold text-slate-800">
                        [{log.branchCode}] {log.productName}
                      </span>
                      <p className="text-[11px] text-slate-500 truncate">
                        {log.note} • {log.userName}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-bold shrink-0 ${
                        log.quantityChange >= 0
                          ? "text-emerald-600"
                          : "text-rose-600"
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
