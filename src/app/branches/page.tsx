"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  MapPin,
  Phone,
  Plus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatIdr } from "@/lib/format";
import type { Branch, PublicUser } from "@/lib/types";

interface BranchRow extends Branch {
  totalUnits: number;
  totalOrders: number;
  totalRevenue: number;
}

export default function BranchesPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BranchRow | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = user?.role === "super_admin";

  const fetchBranches = useCallback(async () => {
    const res = await fetch("/api/branches", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as { branches: BranchRow[] };
  }, []);

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchBranches();
      if (json) setBranches(json.branches);
    } finally {
      setLoading(false);
    }
  }, [fetchBranches]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchBranches()
      .then((json) => {
        if (active && json) setBranches(json.branches);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, fetchBranches]);

  function openCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setCity("");
    setAddress("");
    setPhone("");
    setIsActive(true);
    setError("");
    setModalOpen(true);
  }

  function openEdit(b: BranchRow) {
    setEditing(b);
    setCode(b.code);
    setName(b.name);
    setCity(b.city);
    setAddress(b.address);
    setPhone(b.phone);
    setIsActive(b.isActive);
    setError("");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editing ? `/api/branches/${editing.id}` : "/api/branches";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, city, address, phone, isActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan cabang.");
        return;
      }
      setModalOpen(false);
      await loadBranches();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(b: BranchRow) {
    if (!confirm(`Hapus cabang "${b.name}" (${b.code})?`)) return;
    const res = await fetch(`/api/branches/${b.id}`, { method: "DELETE" });
    if (res.ok) await loadBranches();
  }

  return (
    <AppShell
      title="Cabang & Gudang Distribusi"
      subtitle="Pengelolaan jaringan gudang pusat dan regional PT AuraTech Commerce Indonesia"
      onUserLoaded={(u) => setUser(u)}
    >
      <div className="space-y-4">
        {isAdmin && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Cabang Baru</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center text-xs text-[var(--text-muted)]">
            Memuat data cabang...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {branches.map((b) => (
              <div
                key={b.id}
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-md">
                            {b.code}
                          </span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-md font-medium border ${
                              b.isActive
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                                : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                            }`}
                          >
                            {b.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-main)] mt-1">
                          {b.name}
                        </h3>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(b)}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-[var(--text-muted)]">
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[var(--text-main)]0 shrink-0" />
                      <span>
                        {b.address} ({b.city})
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-[var(--text-main)]0 shrink-0" />
                      <span>{b.phone}</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3.5 border-t border-[var(--border-subtle)]">
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Stok Gudang</p>
                    <p className="text-sm font-bold tabular-nums text-[var(--text-main)]">
                      {b.totalUnits} unit
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Order Valid</p>
                    <p className="text-sm font-bold tabular-nums text-[var(--text-main)]">
                      {b.totalOrders} order
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Total Omzet</p>
                    <p className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatIdr(b.totalRevenue)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-main)]">
                {editing ? "Edit Cabang" : "Tambah Cabang Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {error && (
                <div className="rounded-lg px-3 py-2 text-xs bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Kode Cabang
                  </label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="SMG-05"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm font-mono uppercase text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Kota
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Semarang"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Nama Cabang / Gudang
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cabang Semarang Tengah"
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Alamat Lengkap
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Pandanaran No. 45"
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Telepon
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="024-8310-9900"
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-main)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-blue-500"
                  />
                  <span>Cabang Berstatus Aktif</span>
                </label>
              )}

              <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Simpan Cabang"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
