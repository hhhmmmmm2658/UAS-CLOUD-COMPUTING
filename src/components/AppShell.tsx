"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Building2,
  Cloud,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "@/lib/format";
import type { Branch, PublicUser } from "@/lib/types";

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  onUserLoaded?: (user: PublicUser, branch: Branch | null) => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard Analitik", icon: LayoutDashboard },
  { href: "/products", label: "Produk & Katalog", icon: Package },
  { href: "/inventory", label: "Stok & Mutasi Cabang", icon: Warehouse },
  { href: "/orders", label: "Transaksi & Order", icon: ShoppingBag },
  { href: "/branches", label: "Cabang & Gudang", icon: Building2 },
  { href: "/reports", label: "Laporan & Export", icon: FileSpreadsheet },
  {
    href: "/users",
    label: "IAM & Pengguna",
    icon: Users,
    roles: ["super_admin"] as const,
  },
];

export function AppShell({
  children,
  title,
  subtitle,
  onUserLoaded,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login/admin");
          return;
        }
        const data = (await res.json()) as {
          user: PublicUser;
          branch: Branch | null;
        };
        if (!active) return;
        if (data.user.role === "customer") {
          router.replace("/account");
          return;
        }
        setUser(data.user);
        setBranch(data.branch);
        onUserLoaded?.(data.user, data.branch);
      } catch {
        router.replace("/login/admin");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMe();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login/admin");
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white animate-pulse">
            <Cloud className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-600">
            Menyambungkan ke AuraCloud Ops...
          </p>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) =>
    item.roles ? (item.roles as readonly string[]).includes(user.role) : true,
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/80">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">
              AuraTech Ops
            </div>
            <div className="text-[11px] text-slate-400">
              PT AuraTech Commerce ID
            </div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5 flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-emerald-300 truncate">
              Public Cloud • Synced
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {branch ? `${branch.code} (${branch.city})` : "All 4 Branches"}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                  : "text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-800/80">
          <Link
            href="/shop"
            className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
          >
            <span>Lihat Toko Laptop (/shop)</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="rounded-xl bg-slate-900/80 p-3 border border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sky-400 shrink-0" />
            <span className="text-xs font-semibold text-white truncate">
              {user.fullName}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {user.email}
          </p>
          <span
            className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${ROLE_BADGE_CLASSES[user.role]}`}
          >
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-rose-950/50 hover:text-rose-300 hover:border-rose-900/60 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar dari Sesi
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
              <BarChart3 className="h-3.5 w-3.5" />
              Real-Time Cloud DB
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
