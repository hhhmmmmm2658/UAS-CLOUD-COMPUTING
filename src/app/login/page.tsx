import Link from "next/link";
import { ArrowRight, Cloud, ShieldCheck, ShoppingBag } from "lucide-react";

export default function LoginPortalPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-white">
      <div className="mx-auto flex min-h-[80vh] max-w-4xl flex-col justify-center">
        <Link href="/shop" className="mb-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600">
            <Cloud className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-lg font-bold">AuraTech Cloud</span>
            <span className="block text-xs text-slate-400">
              PT AuraTech Commerce Indonesia
            </span>
          </span>
        </Link>

        <div className="mb-8 max-w-xl">
          <p className="text-sm font-semibold text-sky-300">
            PILIH PORTAL MASUK
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Masuk sesuai jenis akun
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Portal admin dan pelanggan memiliki halaman login terpisah, tetapi
            tetap memakai aplikasi serta database cloud yang sama.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/login/admin"
            className="group rounded-2xl border border-slate-700 bg-slate-900 p-6 transition hover:border-indigo-400"
          >
            <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h2 className="text-xl font-semibold">Admin &amp; Staf</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Dashboard operasional, pengelolaan produk, stok, transaksi,
              laporan, dan daftar akun.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-300">
              Masuk portal admin <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/login/user"
            className="group rounded-2xl border border-slate-700 bg-slate-900 p-6 transition hover:border-emerald-400"
          >
            <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <h2 className="text-xl font-semibold">Pelanggan</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Buat akun pelanggan, masuk ke toko laptop, dan lihat pesanan yang
              dibuat dengan akun Anda.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
              Masuk / daftar pelanggan <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>

        <Link
          href="/shop"
          className="mt-8 w-fit text-sm font-medium text-slate-400 hover:text-white"
        >
          Kembali ke etalase toko
        </Link>
      </div>
    </main>
  );
}
