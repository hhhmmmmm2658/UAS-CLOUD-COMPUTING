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
  super_admin: "bg-indigo-50 text-indigo-700 border-indigo-200",
  branch_manager: "bg-sky-50 text-sky-700 border-sky-200",
  staff: "bg-slate-100 text-slate-700 border-slate-200",
  customer: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Diproses: "bg-sky-50 text-sky-700 border-sky-200",
  Dikirim: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Selesai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Batal: "bg-rose-50 text-rose-700 border-rose-200",
};
