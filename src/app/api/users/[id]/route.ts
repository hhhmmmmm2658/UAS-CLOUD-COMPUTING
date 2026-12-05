import { NextRequest, NextResponse } from "next/server";
import { hashPassword, toPublicUser } from "@/lib/auth";
import { jsonError, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, saveDb } from "@/lib/db";
import type { Role } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      fullName?: string;
      role?: Role;
      branchId?: string | null;
      isActive?: boolean;
      password?: string;
    };

    const db = await loadDb();
    const user = db.users.find((u) => u.id === id);
    if (!user) {
      return jsonError("Pengguna tidak ditemukan.", 404);
    }

    if (
      body.role !== undefined &&
      !["super_admin", "branch_manager", "staff"].includes(body.role)
    ) {
      return jsonError("Role admin/staf tidak valid.", 400);
    }

    if (body.fullName !== undefined && body.fullName.trim()) {
      user.fullName = body.fullName.trim();
    }
    if (body.role !== undefined) {
      user.role = body.role;
      if (body.role === "super_admin") {
        user.branchId = null;
      }
    }
    if (body.branchId !== undefined && user.role !== "super_admin") {
      user.branchId = body.branchId;
    }
    if (body.isActive !== undefined) {
      if (user.id === auth.user.id && !body.isActive) {
        return jsonError("Tidak dapat menonaktifkan akun sendiri.", 400);
      }
      user.isActive = Boolean(body.isActive);
    }
    if (body.password && body.password.length >= 6) {
      user.passwordHash = hashPassword(body.password);
    }

    await saveDb(db, { upsertUsers: [user] });
    return NextResponse.json({ user: toPublicUser(user) });
  } catch {
    return jsonError("Gagal memperbarui data pengguna.", 400);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return jsonError("Tidak dapat menghapus akun yang sedang aktif.", 400);
  }

  const db = await loadDb();
  if (!db.users.some((u) => u.id === id)) {
    return jsonError("Pengguna tidak ditemukan.", 404);
  }

  db.users = db.users.filter((u) => u.id !== id);
  await saveDb(db, { deleteUserId: id });
  return NextResponse.json({ ok: true });
}
