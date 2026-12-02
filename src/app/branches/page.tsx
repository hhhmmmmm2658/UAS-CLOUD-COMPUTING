"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Edit3,
  MapPin,
  Phone,
  Plus,
  Trash2,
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
      subtitle="Pengelolaan jaringan gudang pusat dan regional PT Aura Commerce Indonesia"
      onUserLoaded={(u) => setUser(u)}
    >
      <div className="space-y-6">
        {isAdmin && (
          <div className="flex justify-end">
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Tambah Cabang Baru
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-400">
            Memuat data cabang...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {branches.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                            {b.code}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              b.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {b.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1">
                          {b.name}
                        </h3>
                      </div>
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                          title="Edit Cabang"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Hapus Cabang"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      {b.address} ({b.city})
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      {b.phone}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-[11px] text-slate-400">Stok Gudang</p>
                    <p className="text-sm font-bold text-slate-900">
                      {b.totalUnits} unit
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Order Valid</p>
                    <p className="text-sm font-bold text-slate-900">
                      {b.totalOrders} order
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Total Omzet</p>
                    <p className="text-sm font-bold text-indigo-700">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? "Edit Cabang" : "Tambah Cabang Baru"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Cabang
                  </label>
                  <input
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="SMG-05"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kota
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Semarang"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Cabang / Gudang
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Cabang Semarang Tengah"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Pandanaran No. 45"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telepon
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="024-8310-9900"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Cabang Berstatus Aktif
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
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
