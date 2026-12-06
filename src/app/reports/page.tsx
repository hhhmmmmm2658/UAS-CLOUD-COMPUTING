"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatDate, formatIdr } from "@/lib/format";
import type { Branch, OrderStatus, PublicUser } from "@/lib/types";

interface ReportPayload {
  kpis: {
    totalRevenue: number;
    totalOrdersCount: number;
    lowStockCount: number;
  };
  branchComparison: Array<{
    branchId: string;
    code: string;
    name: string;
    city: string;
    revenue: number;
    ordersCount: number;
    totalUnits: number;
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
  branches: Branch[];
}

export default function ReportsPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [branchId, setBranchId] = useState("all");
  const [data, setData] = useState<ReportPayload | null>(null);
  const [generatedAt, setGeneratedAt] = useState<string>("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    const qs =
      branchId !== "all" ? `?branchId=${encodeURIComponent(branchId)}` : "";
    fetch(`/api/dashboard${qs}`, { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ReportPayload>) : null))
      .then((json) => {
        if (active && json) {
          setData(json);
          setGeneratedAt(new Date().toISOString());
        }
      });
    return () => {
      active = false;
    };
  }, [user, branchId]);

  const exportQuery =
    branchId !== "all" ? `&branchId=${encodeURIComponent(branchId)}` : "";

  const totalUnitsAll =
    data?.branchComparison.reduce((sum, b) => sum + b.totalUnits, 0) ?? 0;

  return (
    <AppShell
      title="Laporan & Export Data"
      subtitle="Rekap valuasi stok cabang, performa penjualan laptop, serta export CSV dan PDF"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Summary KPI Strip */}
        <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              Total Omzet Terkonsolidasi
            </div>
            <div className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {data ? formatIdr(data.kpis.totalRevenue) : "—"}
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Dari {data?.kpis.totalOrdersCount ?? 0} order valid
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              Total Stok Unit Cabang
            </div>
            <div className="text-xl font-bold tabular-nums text-[var(--text-main)]">
              {totalUnitsAll.toLocaleString("id-ID")} unit
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Tersebar di {data?.branchComparison.length ?? 0} gudang aktif
            </div>
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              SKU Stok Kritis
            </div>
            <div className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {data ? data.kpis.lowStockCount : "—"} SKU
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Perlu monitoring restock berkala
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="no-print bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Filter Cabang:
            </span>
            {user?.role === "super_admin" ? (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-xs sm:text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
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
                Cabang Sendiri
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/reports/export?type=orders${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white"
            >
              <Download className="w-4 h-4" />
              <span>Export Penjualan (CSV)</span>
            </a>
            <a
              href={`/api/reports/export?type=inventory${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)]"
            >
              <FileText className="w-4 h-4" />
              <span>Export Stok Gudang (CSV)</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg py-2 px-3.5 text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Report Sheet */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden print:bg-white print:border-gray-300 print:text-slate-900">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] print:border-gray-300 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 print:text-slate-600">
                PT AuraTech Commerce Indonesia
              </p>
              <h2 className="text-base font-bold text-[var(--text-main)] print:text-slate-900 mt-0.5">
                Laporan Penjualan Laptop &amp; Stok Cabang Terpusat
              </h2>
              <p className="text-xs text-[var(--text-muted)] print:text-slate-600 mt-0.5">
                Digenerate real-time dari AuraTech Ops pada{" "}
                {generatedAt ? formatDate(generatedAt) : "—"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--text-muted)] print:text-slate-600">
                Total Omzet Terkonsolidasi
              </p>
              <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 print:text-slate-900">
                {data ? formatIdr(data.kpis.totalRevenue) : "—"}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--text-main)] print:text-slate-900">
                1. Rekap Kinerja Cabang &amp; Gudang
              </h3>
              <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] print:border-gray-300">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)] print:bg-slate-100 print:text-slate-700 print:border-gray-300">
                      <th className="py-3 px-4 font-medium">Kode</th>
                      <th className="py-3 px-3 font-medium">Nama Cabang</th>
                      <th className="py-3 px-3 font-medium">Kota</th>
                      <th className="py-3 px-3 font-medium text-right">
                        Total Stok
                      </th>
                      <th className="py-3 px-3 font-medium text-right">
                        Jumlah Order
                      </th>
                      <th className="py-3 px-4 font-medium text-right">
                        Total Omzet
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)] print:divide-gray-200">
                    {data?.branchComparison.map((b) => (
                      <tr
                        key={b.branchId}
                        className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 print:text-slate-900">
                          {b.code}
                        </td>
                        <td className="py-3 px-3 font-medium text-[var(--text-main)] print:text-slate-900">
                          {b.name}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-muted)] print:text-slate-600">
                          {b.city}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--text-main)] print:text-slate-900">
                          {b.totalUnits} unit
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--text-main)] print:text-slate-900">
                          {b.ordersCount}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 print:text-slate-900">
                          {formatIdr(b.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--text-main)] print:text-slate-900">
                2. Daftar Transaksi Order Terbaru
              </h3>
              <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] print:border-gray-300">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)] print:bg-slate-100 print:text-slate-700 print:border-gray-300">
                      <th className="py-3 px-4 font-medium">No. Order</th>
                      <th className="py-3 px-3 font-medium">Tanggal</th>
                      <th className="py-3 px-3 font-medium">Cabang</th>
                      <th className="py-3 px-3 font-medium">Pelanggan</th>
                      <th className="py-3 px-3 font-medium">Kanal</th>
                      <th className="py-3 px-3 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-row)] print:divide-gray-200">
                    {data?.recentOrders.map((o) => (
                      <tr
                        key={o.id}
                        className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400 print:text-slate-900">
                          {o.orderNumber}
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--text-muted)] print:text-slate-600">
                          {formatDate(o.createdAt)}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-[var(--text-main)] print:text-slate-900">
                          {o.branchCode}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-main)] print:text-slate-900">
                          {o.customerName}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-muted)] print:text-slate-700">
                          {o.channel}
                        </td>
                        <td className="py-3 px-3 text-[var(--text-main)] print:text-slate-900">
                          {o.status}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 print:text-slate-900">
                          {formatIdr(o.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
