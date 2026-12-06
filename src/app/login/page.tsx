import Link from "next/link";
import { ArrowRight, Laptop, ShieldCheck, ShoppingBag } from "lucide-react";

export default function LoginPortalPage() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center p-4 bg-[#0b1120] text-slate-100">
      <div className="w-full max-w-3xl bg-[#131c31] border border-[#24324d] rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <Link href="/shop" className="inline-flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Laptop className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-50">
              AuraTech Store &amp; Cloud Ops
            </h1>
          </Link>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            PT AuraTech Commerce Indonesia &mdash; Pilih portal masuk sesuai peran akun Anda
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/login/admin"
            className="group rounded-xl border border-[#24324d] bg-[#0b1120] p-5 transition-colors hover:border-blue-500/60 space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-50">
                Admin &amp; Staf Cabang
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Dashboard analitik, manajemen katalog laptop, mutasi stok cabang,
                order omnichannel, laporan, dan IAM.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 group-hover:text-blue-300">
              Masuk Portal Admin <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          <Link
            href="/login/user"
            className="group rounded-xl border border-[#24324d] bg-[#0b1120] p-5 transition-colors hover:border-emerald-500/60 space-y-3"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-50">
                Pelanggan Toko Laptop
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Buat akun pelanggan, masuk ke katalog toko laptop resmi, dan pesan
                unit langsung dari cabang terdekat.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 group-hover:text-emerald-300">
              Masuk / Daftar Pelanggan <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>

        <div className="pt-4 border-t border-[#24324d] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Sistem Inventori &amp; E-Commerce Terpusat</span>
          </div>
          <Link
            href="/shop"
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            Kembali ke Etalase Toko &rarr;
          </Link>
        </div>
      </div>
    </main>
  );
}
