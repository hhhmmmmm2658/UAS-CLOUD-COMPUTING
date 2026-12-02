"use client";

import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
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

  return (
    <AppShell
      title="Laporan & Export Data Instan"
      subtitle="Rekap real-time (< 5 detik) untuk membuktikan efisiensi Cloud Computing dibanding rekap manual"
      onUserLoaded={(u) => {
        setUser(u);
        if (u.role !== "super_admin" && u.branchId) {
          setBranchId(u.branchId);
        }
      }}
    >
      <div className="space-y-6">
        {/* Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700">
              Filter Cabang:
            </span>
            {user?.role === "super_admin" ? (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="all">Semua Cabang</option>
                {data?.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl">
                Cabang Sendiri
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/reports/export?type=orders${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export Penjualan (CSV)
            </a>
            <a
              href={`/api/reports/export?type=inventory${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-semibold text-sky-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export Stok Gudang (CSV)
            </a>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Laporan PDF
            </button>
          </div>
        </div>

        {/* Printable Report Sheet */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                PT AuraTech Commerce Indonesia
              </p>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Laporan Penjualan Laptop &amp; Stok Cabang Terpusat
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Digenerate real-time dari AuraCloud Ops pada{" "}
                {generatedAt ? formatDate(generatedAt) : "—"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Total Omzet Terkonsolidasi</p>
              <p className="text-2xl font-bold text-indigo-700">
                {data ? formatIdr(data.kpis.totalRevenue) : "—"}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              1. Rekap Kinerja Cabang &amp; Gudang
            </h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">Kode</th>
                  <th className="px-4 py-2.5">Nama Cabang</th>
                  <th className="px-4 py-2.5">Kota</th>
                  <th className="px-4 py-2.5">Total Stok</th>
                  <th className="px-4 py-2.5">Jumlah Order</th>
                  <th className="px-4 py-2.5 text-right">Total Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.branchComparison.map((b) => (
                  <tr key={b.branchId}>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                      {b.code}
                    </td>
                    <td className="px-4 py-2.5 font-medium">{b.name}</td>
                    <td className="px-4 py-2.5 text-slate-500">{b.city}</td>
                    <td className="px-4 py-2.5">{b.totalUnits} unit</td>
                    <td className="px-4 py-2.5">{b.ordersCount}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatIdr(b.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              2. Daftar Transaksi Order Terbaru
            </h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">No. Order</th>
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Cabang</th>
                  <th className="px-4 py-2.5">Pelanggan</th>
                  <th className="px-4 py-2.5">Kanal</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {o.orderNumber}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {formatDate(o.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {o.branchCode}
                    </td>
                    <td className="px-4 py-2.5">{o.customerName}</td>
                    <td className="px-4 py-2.5">{o.channel}</td>
                    <td className="px-4 py-2.5">{o.status}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatIdr(o.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
