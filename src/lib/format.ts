import type { OrderStatus, Role } from "./types";

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortIdr(amount: number): string {
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1)}jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}rb`;
  }
  return formatIdr(amount);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin (CEO)",
  branch_manager: "Manager Cabang",
  staff: "Staff Operasional",
  customer: "Pelanggan",
};

export const ROLE_BADGE_CLASSES: Record<Role, string> = {
  super_admin: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  branch_manager: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  staff: "bg-[#1a2540] text-slate-300 border-[#24324d]",
  customer: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

export const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  Pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Diproses: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Dikirim: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Selesai: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Batal: "bg-red-500/15 text-red-400 border-red-500/30",
};
