"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Laptop, Lock, Mail } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    shortLabel: "Demo CEO",
    label: "CEO / Super Admin (Pusat)",
    email: "ceo@auracommerce.id",
    pass: "admin123",
    primary: true,
  },
  {
    shortLabel: "Demo Manager",
    label: "Manager Cabang Jakarta",
    email: "jakarta@auracommerce.id",
    pass: "manager123",
    primary: false,
  },
  {
    shortLabel: "Demo Staff",
    label: "Staff Cabang Bandung",
    email: "staff@auracommerce.id",
    pass: "staff123",
    primary: false,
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
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0b1120] text-slate-100">
      <div className="w-full max-w-md bg-[#131c31] border border-[#24324d] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-blue-500 text-white mx-auto flex items-center justify-center shadow-md shadow-blue-500/20">
            <Laptop className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-50">
            AuraTech Ops
          </h1>
          <p className="text-xs text-slate-400">
            PT AuraTech Commerce Indonesia &mdash; Portal Admin &amp; Inventori Laptop
          </p>
        </div>

        {error && (
          <div className="rounded-lg px-3.5 py-2.5 text-xs border bg-red-500/10 border-red-500/30 text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Email Perusahaan
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@auracommerce.id"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-400">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan sandi"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg py-2.5 text-sm font-semibold bg-blue-500 hover:bg-blue-600 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Memproses..." : "Masuk ke AuraTech Ops"}
          </button>
        </form>

        <div className="pt-4 border-t border-[#24324d] space-y-2.5">
          <p className="text-xs text-center text-slate-400">
            Login Cepat Demo IAM (RBAC 3 Peran):
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                title={acc.label}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  submitLogin(acc.email, acc.pass);
                }}
                className={`rounded-lg px-2.5 py-2 text-xs cursor-pointer disabled:opacity-50 ${
                  acc.primary
                    ? "font-semibold bg-blue-500/15 border border-blue-500/40 hover:bg-blue-500/25 text-blue-300"
                    : "font-medium bg-[#1a2540] border border-[#24324d] hover:bg-[#223052] text-slate-100"
                }`}
              >
                {acc.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between text-xs">
          <Link href="/shop" className="text-slate-400 hover:text-slate-200">
            &larr; Etalase Toko
          </Link>
          <Link
            href="/login/user"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Login Pelanggan
          </Link>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Sistem Inventori Terpusat &bull; 4 Cabang Cloud</span>
        </div>
      </div>
    </div>
  );
}
