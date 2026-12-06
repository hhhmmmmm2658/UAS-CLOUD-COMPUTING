"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Box,
  Building2,
  ExternalLink,
  FileSpreadsheet,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ROLE_LABELS } from "@/lib/format";
import type { Branch, PublicUser } from "@/lib/types";

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  onUserLoaded?: (user: PublicUser, branch: Branch | null) => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard Analitik", icon: LayoutDashboard },
  { href: "/products", label: "Katalog Laptop", icon: Package },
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
          router.replace("/shop");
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
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-page)] text-[var(--text-muted)] text-sm">
        Memuat AuraTech Ops...
      </div>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) =>
    item.roles ? (item.roles as readonly string[]).includes(user.role) : true,
  );

  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-header)] text-[var(--text-main)]">
      <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm truncate text-[var(--text-main)]">
              AuraTech Ops
            </div>
            <div className="text-xs truncate text-[var(--text-muted)]">
              PT AuraTech Commerce ID
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          aria-label="Tutup Menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--border-subtle)] space-y-2.5">
        <Link
          href="/shop"
          className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-300 dark:hover:bg-blue-500/25 flex items-center justify-center gap-1.5"
        >
          <Box className="w-3.5 h-3.5" />
          <span>Buka Toko Laptop</span>
          <ExternalLink className="w-3 h-3" />
        </Link>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
              {initials || "AT"}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate text-[var(--text-main)]">
                {user.fullName}
              </div>
              <div className="text-xs truncate text-[var(--text-muted)]">
                {ROLE_LABELS[user.role]}
                {branch ? ` • ${branch.code}` : ""}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar / Ganti Akun"
            className="p-1.5 rounded-md border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-page)] text-[var(--text-main)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 border-r border-[var(--border-subtle)] lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div className="relative z-50 w-64 h-full border-r border-[var(--border-subtle)]">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-20 bg-[var(--bg-header)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-main)] cursor-pointer"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate text-[var(--text-main)]">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
              <span>
                Cloud Synced &bull;{" "}
                {branch ? `${branch.code} (${branch.city})` : "Multi-Cabang"}
              </span>
            </div>
          </div>
        </header>

        <main className="print-full flex-1 p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
