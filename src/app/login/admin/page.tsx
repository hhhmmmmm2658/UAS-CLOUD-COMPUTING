"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  Cloud,
  Database,
  HardDrive,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "CEO / Super Admin (Pusat)",
    desc: "Akses penuh 4 cabang, IAM, produk, order & laporan",
    email: "ceo@auracommerce.id",
    pass: "admin123",
    badge: "super_admin",
  },
  {
    label: "Manager Cabang Jakarta",
    desc: "Kelola stok & order khusus JKT-01",
    email: "jakarta@auracommerce.id",
    pass: "manager123",
    badge: "branch_manager",
  },
  {
    label: "Staff Cabang Bandung",
    desc: "Input order & cek stok BDG-02",
    email: "staff@auracommerce.id",
    pass: "staff123",
    badge: "staff",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("ceo@auracommerce.id");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPass: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: targetEmail,
          password: targetPass,
          portal: "admin",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(email, password);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-950">
      {/* Left Brand & Cloud Architecture Hero */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Cloud className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">AuraTech Ops</p>
            <p className="text-xs text-slate-400">
              PT AuraTech Commerce Indonesia • Toko Laptop Resmi
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-500/10 border border-sky-400/20 px-3.5 py-1 text-xs font-medium text-sky-300">
            Public Cloud Centralized Command Center
          </span>
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Satu Platform Cloud untuk 4 Cabang &amp; Toko Penjualan Laptop Online.
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Menghilangkan selisih stok laptop antar cabang Jakarta, Bandung,
            Surabaya, dan Medan dengan sinkronisasi checkout real-time, Cloud
            Object Storage, dan kontrol akses IAM berbasis peran.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <Database className="h-5 w-5 text-sky-400 mb-2" />
              <p className="text-sm font-semibold">Centralized DB</p>
              <p className="text-xs text-slate-400 mt-1">
                Zero overselling dengan potongan stok transaksional.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <HardDrive className="h-5 w-5 text-indigo-400 mb-2" />
              <p className="text-sm font-semibold">Object Storage</p>
              <p className="text-xs text-slate-400 mt-1">
                Aset foto produk &amp; resi tersimpan terpusat di cloud.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <ShieldCheck className="h-5 w-5 text-emerald-400 mb-2" />
              <p className="text-sm font-semibold">IAM &amp; Audit Trail</p>
              <p className="text-xs text-slate-400 mt-1">
                RBAC 3 peran &amp; log mutasi stok otomatis.
              </p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <UserCheck className="h-5 w-5 text-amber-400 mb-2" />
              <p className="text-sm font-semibold">Laporan Instan</p>
              <p className="text-xs text-slate-400 mt-1">
                Rekap analitik &amp; export CSV/PDF dalam 1 klik.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Prototipe Tugas Akhir Cloud Computing • Studi Kasus PT Aura Commerce
          Indonesia
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">AuraCloud Ops</h1>
              <p className="text-xs text-slate-500">PT Aura Commerce Indonesia</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Masuk ke Sistem
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Autentikasi IAM berbasis peran untuk akses operasional cloud.
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Perusahaan
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="nama@auracommerce.id"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="••••••••"
                  />
                  <Lock className="h-4 w-4 text-slate-400 absolute right-3.5 top-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? "Memverifikasi IAM..." : "Masuk Sekarang"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Login Cepat Demo IAM (1-Klik)
              </p>
              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                      submitLogin(acc.email, acc.pass);
                    }}
                    className="w-full text-left rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 px-3.5 py-2.5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 group-hover:text-indigo-700">
                        {acc.label}
                      </span>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        {acc.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {acc.desc}
                    </p>
                  </button>
                ))}
              </div>
              <div className="pt-2 text-center">
                <Link
                  href="/login/user"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Login pelanggan? Masuk ke portal user
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
