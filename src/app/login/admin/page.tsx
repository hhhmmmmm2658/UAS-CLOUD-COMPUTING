"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Laptop, Lock, Mail, User } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [registering, setRegistering] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPass: string) {
    setMessage(null);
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
        setMessage({ type: "error", text: data.error || "Gagal masuk." });
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      setMessage({
        type: "error",
        text: "Koneksi gagal. Pastikan server berjalan.",
      });
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!registering) {
      await submitLogin(email, password);
      return;
    }

    setMessage(null);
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
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error || "Gagal mendaftarkan akun admin.",
        });
        setLoading(false);
        return;
      }

      setRegistering(false);
      setFullName("");
      setPassword("");
      setMessage({
        type: "success",
        text: "Pendaftaran admin berhasil! Silakan login dengan email dan password Anda untuk masuk.",
      });
    } catch {
      setMessage({
        type: "error",
        text: "Koneksi gagal. Pastikan server berjalan.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-[var(--bg-page)] text-[var(--text-main)]">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/shop" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Laptop className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-main)]">
              AuraTech Ops
            </h1>
          </Link>
          <p className="text-xs text-[var(--text-muted)]">
            PT AuraTech Commerce Indonesia &mdash; Portal Admin Toko Laptop
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs">
          <button
            type="button"
            onClick={() => {
              setRegistering(false);
              setMessage(null);
            }}
            className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              !registering
                ? "bg-blue-600 dark:bg-blue-500 text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            Login Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setRegistering(true);
              setMessage(null);
            }}
            className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              registering
                ? "bg-blue-600 dark:bg-blue-500 text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            Daftar Admin
          </button>
        </div>

        {message && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs border ${
              message.type === "error"
                ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300"
                : "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {registering && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-fullName"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Nama Lengkap Admin
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-fullName"
                  required
                  maxLength={120}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Gathan"
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gathan@auracommerce.id"
                className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Password {registering && "(minimal 6 karakter)"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type="password"
                required
                minLength={registering ? 6 : undefined}
                autoComplete={registering ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan sandi"
                className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg py-2.5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "Memproses..."
              : registering
                ? "Daftar Admin"
                : "Masuk sebagai Admin"}
          </button>
        </form>

        {!registering && (
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
            <p className="text-xs text-center text-[var(--text-muted)]">
              Akses Cepat Akun Demo:
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setEmail("ceo@auracommerce.id");
                setPassword("admin123");
                submitLogin("ceo@auracommerce.id", "admin123");
              }}
              className="w-full rounded-lg px-3 py-2 text-xs font-semibold bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:border-blue-500/40 dark:hover:bg-blue-500/25 dark:text-blue-300 cursor-pointer disabled:opacity-50"
            >
              Demo Super Admin (CEO)
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-between text-xs">
          <Link
            href="/shop"
            className="text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            &larr; Kembali ke Toko
          </Link>
          <Link
            href="/login/user"
            className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Portal Pelanggan
          </Link>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] pt-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          <span>Sistem Inventori Terpusat &bull; Akses Aman HTTPS</span>
        </div>
      </div>
    </div>
  );
}
