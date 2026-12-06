"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Laptop, Lock, Mail, User } from "lucide-react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [registering, setRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(
        registering ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(registering ? { fullName } : {}),
            email,
            password,
            portal: "customer",
          }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Tidak dapat memproses akun.");
        return;
      }
      router.replace("/shop");
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
    } finally {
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
              AuraTech Store
            </h1>
          </Link>
          <p className="text-xs text-slate-400">
            PT AuraTech Commerce Indonesia &mdash; Portal Pelanggan Toko Laptop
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
            Masuk (Login)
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
            Daftar Akun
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
                htmlFor="fullName"
                className="block text-xs font-medium text-slate-400"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="fullName"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Masukkan nama lengkap"
                  className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-medium text-slate-400"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-lg bg-[#0b1120] border border-[#24324d] pl-9 pr-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-medium text-slate-400"
            >
              Password {registering && "(minimal 6 karakter)"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                required
                minLength={registering ? 6 : undefined}
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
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
            {loading
              ? "Memproses..."
              : registering
                ? "Daftar & Masuk ke Toko"
                : "Masuk sebagai Pelanggan"}
          </button>
        </form>

        <div className="pt-3 border-t border-[#24324d] flex justify-between text-xs">
          <Link href="/shop" className="text-slate-400 hover:text-slate-200">
            &larr; Kembali ke Toko
          </Link>
          <Link
            href="/login/admin"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Portal Admin
          </Link>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Toko Laptop Resmi &bull; Akses Aman HTTPS</span>
        </div>
      </div>
    </div>
  );
}
