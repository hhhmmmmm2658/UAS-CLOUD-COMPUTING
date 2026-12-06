import Link from "next/link";
import { ArrowRight, Laptop, ShieldCheck, ShoppingBag } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPortalPage() {
  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 bg-[var(--bg-page)] text-[var(--text-main)]">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/shop" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Laptop className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-main)]">
              AuraTech Store &amp; Cloud Ops
            </h1>
          </Link>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            PT AuraTech Commerce Indonesia &mdash; Pilih portal masuk sesuai peran akun Anda
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/login/admin"
            className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5 transition-colors hover:border-blue-500/60 space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-main)]">
                Admin Toko Laptop
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Dashboard analitik, manajemen katalog laptop, stok cabang,
                order omnichannel, laporan, dan IAM.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              Masuk / Daftar Admin <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            href="/login/user"
            className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-5 transition-colors hover:border-emerald-500/60 space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-main)]">
                Pelanggan Toko Laptop
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                Buat akun pelanggan, masuk ke katalog toko laptop resmi, dan pesan
                unit langsung dari cabang terdekat.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Masuk / Daftar Pelanggan <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>Sistem Inventori &amp; E-Commerce Laptop Terpusat</span>
          </div>
          <Link
            href="/shop"
            className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Kembali ke Etalase Toko &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
