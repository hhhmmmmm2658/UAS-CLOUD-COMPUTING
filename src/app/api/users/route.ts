import { NextRequest, NextResponse } from "next/server";
import { hashPassword, toPublicUser } from "@/lib/auth";
import { jsonError, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, makeId, saveDb } from "@/lib/db";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["super_admin", "branch_manager", "staff"];

export async function GET() {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  const db = await loadDb();
  const branchMap = new Map(db.branches.map((b) => [b.id, b]));
  const users = db.users.map((u) => ({
    ...toPublicUser(u),
    branchName: u.branchId
      ? branchMap.get(u.branchId)?.name || "-"
      : u.role === "customer"
        ? "Pelanggan Online"
        : "Semua Cabang (Pusat)",
  }));

  return NextResponse.json({
    users,
    branches: db.branches,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      role?: Role;
      branchId?: string | null;
    };

    const fullName = body.fullName?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";
    const role = body.role;
    const branchId = role === "super_admin" ? null : body.branchId || null;

    if (
      !fullName ||
      !email ||
      password.length < 6 ||
      !role ||
      !ROLES.includes(role)
    ) {
      return jsonError(
        "Nama, email, role valid, dan password minimal 6 karakter wajib diisi.",
        400,
      );
    }
    if (role !== "super_admin" && !branchId) {
      return jsonError(
        "Manager Cabang dan Staff wajib ditempatkan pada satu cabang.",
        400,
      );
    }

    const db = await loadDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return jsonError(`Email ${email} sudah terdaftar.`, 409);
    }

    const newUser = {
      id: makeId("usr"),
      fullName,
      email,
      passwordHash: hashPassword(password),
      role,
      branchId,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    await saveDb(db, { upsertUsers: [newUser] });

    return NextResponse.json({ user: toPublicUser(newUser) }, { status: 201 });
  } catch {
    return jsonError("Gagal membuat pengguna baru.", 400);
  }
}
