"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, ShieldAlert, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ROLE_BADGE_CLASSES, ROLE_LABELS } from "@/lib/format";
import type { Branch, PublicUser, Role } from "@/lib/types";

interface UserRow extends PublicUser {
  branchName: string;
}

export default function UsersPage() {
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [userList, setUserList] = useState<"employees" | "customers">(
    "employees",
  );
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("super_admin");
  const [branchId, setBranchId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as {
      users: UserRow[];
      branches: Branch[];
    };
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const json = await fetchUsers();
      if (json) {
        setUsers(json.users);
        setBranches(json.branches);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchUsers]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== "super_admin") return;
    let active = true;
    fetchUsers()
      .then((json) => {
        if (active && json) {
          setUsers(json.users);
          setBranches(json.branches);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser, fetchUsers]);

  function openCreate() {
    setEditing(null);
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("super_admin");
    setBranchId(branches[0]?.id || "br-jkt");
    setIsActive(true);
    setError("");
    setModalOpen(true);
  }

  function openEdit(u: UserRow) {
    setEditing(u);
    setFullName(u.fullName);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setBranchId(u.branchId || branches[0]?.id || "br-jkt");
    setIsActive(u.isActive);
    setError("");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editing ? `/api/users/${editing.id}` : "/api/users";
      const method = editing ? "PATCH" : "POST";
      const payload: Record<string, unknown> = {
        fullName,
        role,
        branchId: role === "super_admin" ? null : branchId,
        isActive,
      };
      if (!editing) {
        payload.email = email;
        payload.password = password;
      } else if (password.trim()) {
        payload.password = password;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengguna.");
        return;
      }
      setModalOpen(false);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(u: UserRow) {
    if (!confirm(`Hapus akun ${u.fullName} (${u.email})?`)) return;
    const res = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
    if (res.ok) await loadUsers();
  }

  const visibleUsers = users.filter((user) =>
    userList === "customers"
      ? user.role === "customer"
      : user.role !== "customer",
  );

  return (
    <AppShell
      title="IAM & Manajemen Pengguna"
      subtitle="Kontrol akses berbasis peran (RBAC) untuk Super Admin dan Pelanggan"
      onUserLoaded={(u) => setCurrentUser(u)}
    >
      {currentUser && currentUser.role !== "super_admin" ? (
        <div className="bg-[var(--bg-surface)] border border-red-200 dark:border-red-500/30 rounded-xl p-8 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-red-600 dark:text-red-400 mx-auto" />
          <h2 className="text-base font-bold text-[var(--text-main)]">
            Akses Dibatasi Kebijakan IAM
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)]">
            Hanya peran <strong className="text-[var(--text-main)]">Super Admin (CEO)</strong>{" "}
            yang diizinkan mengelola akun dan hak akses pengguna.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex w-fit rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-1">
              <button
                type="button"
                onClick={() => setUserList("employees")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  userList === "employees"
                    ? "bg-blue-600 dark:bg-blue-500 text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                Admin ({users.filter((user) => user.role !== "customer").length})
              </button>
              <button
                type="button"
                onClick={() => setUserList("customers")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  userList === "customers"
                    ? "bg-blue-600 dark:bg-blue-500 text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                User / Pelanggan (
                {users.filter((user) => user.role === "customer").length})
              </button>
            </div>

            {userList === "employees" ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Akun Admin</span>
              </button>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Akun pelanggan dibuat dari portal{" "}
                <strong className="font-mono text-blue-600 dark:text-blue-400">/login/user</strong>.
              </p>
            )}
          </div>

          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-header)] text-xs text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-medium">Nama Lengkap</th>
                    <th className="py-3 px-3 font-medium">Email</th>
                    <th className="py-3 px-3 font-medium">Peran (RBAC)</th>
                    <th className="py-3 px-3 font-medium">Penempatan Cabang</th>
                    <th className="py-3 px-3 font-medium text-center">
                      Status
                    </th>
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-row)] text-xs sm:text-sm">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-xs text-[var(--text-muted)]"
                      >
                        Memuat pengguna...
                      </td>
                    </tr>
                  ) : visibleUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-xs text-[var(--text-muted)]"
                      >
                        {userList === "customers"
                          ? "Belum ada akun pelanggan terdaftar."
                          : "Belum ada akun admin atau staf."}
                      </td>
                    </tr>
                  ) : (
                    visibleUsers.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-[var(--bg-elevated)]/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-xs text-[var(--text-main)]">
                          {u.fullName}
                        </td>
                        <td className="py-3 px-3 text-xs font-mono text-[var(--text-muted)]">
                          {u.email}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block text-xs font-medium px-2 py-0.5 rounded-md border ${ROLE_BADGE_CLASSES[u.role]}`}
                          >
                            {ROLE_LABELS[u.role]}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--text-muted)]">
                          {u.branchName}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-md font-medium border ${
                              u.isActive
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
                                : "bg-red-50 text-red-700 border border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                            }`}
                          >
                            {u.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {u.role === "customer" ? (
                            <span className="text-xs text-[var(--text-main)]0">
                              Akun pelanggan
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(u)}
                                className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-main)] hover:bg-[var(--bg-elevated-hover)] cursor-pointer"
                              >
                                Edit
                              </button>
                              {u.id !== currentUser?.id && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(u)}
                                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30 dark:hover:bg-red-500/25 cursor-pointer"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--text-main)]">
                {editing ? "Edit Akun Pengguna" : "Tambah Akun IAM"}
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

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  Nama Lengkap
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              {!editing && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Email Perusahaan
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@auracommerce.id"
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  {editing
                    ? "Password Baru (Kosongkan jika tidak diubah)"
                    : "Password (Min. 6 karakter)"}
                </label>
                <input
                  required={!editing}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    Peran (Role)
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                  >
                    <option value="super_admin">Super Admin (CEO)</option>
                  </select>
                </div>

                {role !== "super_admin" && (
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[var(--text-muted)]">
                      Cabang Tugas
                    </label>
                    <select
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      className="w-full rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text-main)] focus:outline-none focus:border-blue-500"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} &mdash; {b.city}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {editing && (
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-main)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-blue-500"
                  />
                  <span>Akun Aktif</span>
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
                  {saving ? "Menyimpan..." : "Simpan Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
