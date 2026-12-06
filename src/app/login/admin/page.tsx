"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Building2, Laptop, Lock, Mail, ShieldCheck, User } from "lucide-react";
import type { Branch, Role } from "@/lib/types";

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

const FALLBACK_BRANCHES: Array<Pick<Branch, "id" | "code" | "city">> = [
  { id: "br-jkt", code: "JKT-01", city: "Jakarta Pusat" },
  { id: "br-bdg", code: "BDG-02", city: "Bandung" },
  { id: "br-sby", code: "SBY-03", city: "Surabaya" },
  { id: "br-mdn", code: "MDN-04", city: "Medan" },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [registering, setRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Exclude<Role, "customer">>("super_admin");
  const [branchId, setBranchId] = useState("br-jkt");
  const [branches, setBranches] =
    useState<Array<Pick<Branch, "id" | "code" | "city">>>(FALLBACK_BRANCHES);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/shop", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { branches?: Branch[] } | null) => {
        if (active && data?.branches && data.branches.length > 0) {
          setBranches(data.branches);
          setBranchId(data.branches[0].id);
        }
      })
      .catch(() => {
        // Fallback branches already loaded
      });
    return () => {
      active = false;
    };
  }, []);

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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!registering) {
      await submitLogin(email, password);
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          portal: "admin",
          role,
          branchId: role === "super_admin" ? null : branchId,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal mendaftarkan akun admin.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0b1120] text-slate-100">
      <div className="w-full max-w-md bg-[#131c31] border border-[#24324d] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/shop" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Laptop className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-50">
              AuraTech Ops
            </h1>
          </Link>
          <p className="text-xs text-slate-400">
            PT AuraTech Commerce Indonesia &mdash; Portal Admin Toko Laptop
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-lg bg-[#0b1120] border border-[#24324d] text-xs">
          <button
            type="button"
            onClick={() => {
              setRegistering(false);
              setError("");
            }}
            className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              !registering
                ? "bg-blue-500 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Login Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setRegistering(true);
              setError("");
            }}
            className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              registering
                ? "bg-blue-500 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Daftar Admin
          </button>
        </div>

        {error && (
          <div className="rounded-lg px-3.5 py-2.5 text-xs border bg-red-500/10 border-red-500/30 text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {registering && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-fullName"
                className="block text-xs font-medium text-slate-400"
              >
                Nama Lengkap Admin
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-fullName"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Gathan"
                  className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-slate-400"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gathan@auracommerce.id"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-slate-400"
            >
              Password {registering && "(minimal 6 karakter)"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type="password"
                required
                minLength={registering ? 6 : undefined}
                autoComplete={registering ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan sandi"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {registering && (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-role"
                  className="block text-xs font-medium text-slate-400"
                >
                  Role Akses (RBAC)
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    id="admin-role"
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as Exclude<Role, "customer">)
                    }
                    className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="super_admin">
                      Super Admin / CEO (Akses Penuh)
                    </option>
                    <option value="branch_manager">Manager Cabang</option>
                    <option value="staff">Staff Operasional</option>
                  </select>
                </div>
              </div>

              {role !== "super_admin" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-branch"
                    className="block text-xs font-medium text-slate-400"
                  >
                    Cabang Penugasan
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      id="admin-branch"
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} &mdash; {b.city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg py-2.5 text-sm font-semibold bg-blue-500 hover:bg-blue-600 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "Memproses..."
              : registering
                ? "Daftar & Masuk Admin"
                : "Masuk sebagai Admin"}
          </button>
        </form>

        {!registering && (
          <div className="pt-4 border-t border-[#24324d] space-y-2.5">
            <p className="text-xs text-center text-slate-400">
              Akses Cepat Akun Demo:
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
        )}

        <div className="pt-3 border-t border-[#24324d] flex justify-between text-xs">
          <Link href="/shop" className="text-slate-400 hover:text-slate-200">
            &larr; Kembali ke Toko
          </Link>
          <Link
            href="/login/user"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Portal Pelanggan
          </Link>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Sistem Inventori Terpusat &bull; Akses Aman HTTPS</span>
        </div>
      </div>
    </div>
  );
}
