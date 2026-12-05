"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Cloud, Lock, UserPlus } from "lucide-react";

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
      router.replace("/account");
    } catch {
      setError("Koneksi gagal. Pastikan server berjalan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl sm:p-9">
        <Link href="/shop" className="mb-8 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <Cloud className="h-6 w-6" />
          </span>
          <span>
            <span className="block font-bold text-slate-900">
              AuraTech Store
            </span>
            <span className="block text-xs text-slate-500">
              Portal Pelanggan
            </span>
          </span>
        </Link>

        <h1 className="text-2xl font-bold text-slate-900">
          {registering ? "Buat akun pelanggan" : "Login pelanggan"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Gunakan portal ini untuk akun pelanggan. Akun admin dan staf masuk
          melalui portal terpisah.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {registering && (
            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Nama lengkap
              </label>
              <input
                id="fullName"
                required
                maxLength={120}
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Email
            </label>
            <input
              id="email"
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="nama@email.com"
            />
          </div>
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password {registering && "(minimal 6 karakter)"}
            </label>
            <div className="relative">
              <input
                id="password"
                required
                minLength={registering ? 6 : undefined}
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <Lock className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading
              ? "Memproses..."
              : registering
                ? "Daftar dan masuk"
                : "Masuk sebagai pelanggan"}
            {registering ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setRegistering(!registering);
            setError("");
          }}
          className="mt-5 w-full text-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          {registering
            ? "Sudah punya akun? Login"
            : "Belum punya akun? Daftar pelanggan"}
        </button>
        <div className="mt-6 flex justify-between border-t border-slate-100 pt-5 text-xs">
          <Link href="/shop" className="font-semibold text-slate-500 hover:text-indigo-600">
            Kembali ke toko
          </Link>
          <Link
            href="/login/admin"
            className="font-semibold text-slate-500 hover:text-indigo-600"
          >
            Portal admin
          </Link>
        </div>
      </section>
    </main>
  );
}
