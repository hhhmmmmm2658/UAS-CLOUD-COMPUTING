import { NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieName,
  hashPassword,
  signSessionToken,
  toPublicUser,
} from "@/lib/auth";
import { ADMIN_ROLES, jsonError } from "@/lib/api-helpers";
import { loadDb, makeId, saveDb } from "@/lib/db";
import type { Role } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: {
    fullName?: string;
    email?: string;
    password?: string;
    portal?: "customer" | "admin";
    role?: Role;
    branchId?: string | null;
  };
  try {
    body = (await req.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      portal?: "customer" | "admin";
      role?: Role;
      branchId?: string | null;
    };
  } catch {
    return jsonError("Permintaan pendaftaran tidak valid.", 400);
  }

  const fullName = body.fullName?.trim();
  const email = body.email?.trim().toLowerCase();
  const password = body.password || "";
  const portal = body.portal || "customer";

  if (!["customer", "admin"].includes(portal)) {
    return jsonError("Portal pendaftaran tidak valid.", 400);
  }

  if (
    !fullName ||
    fullName.length > 120 ||
    !email ||
    email.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 6 ||
    password.length > 128
  ) {
    return jsonError(
      "Nama dan email wajib valid; nama maksimal 120 karakter dan password 6 hingga 128 karakter.",
      400,
    );
  }

  const db = await loadDb();
  if (db.users.some((user) => user.email.toLowerCase() === email)) {
    return jsonError("Email tersebut sudah terdaftar.", 409);
  }

  let role: Role = "customer";
  let branchId: string | null = null;

  if (portal === "admin") {
    const requestedRole = body.role || "super_admin";
    if (!ADMIN_ROLES.includes(requestedRole)) {
      return jsonError(
        "Peran admin harus super_admin, branch_manager, atau staff.",
        400,
      );
    }
    role = requestedRole;
    if (role !== "super_admin") {
      const requestedBranch = body.branchId?.trim() || "";
      const validBranch = db.branches.find(
        (b) => b.id === requestedBranch && b.isActive,
      );
      if (!validBranch) {
        return jsonError("Cabang penugasan wajib dipilih dan aktif.", 400);
      }
      branchId = validBranch.id;
    }
  }

  const user = {
    id: makeId("usr"),
    fullName,
    email,
    passwordHash: hashPassword(password),
    role,
    branchId,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  await saveDb(db, { upsertUsers: [user] });

  const res = NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  res.cookies.set(getSessionCookieName(), signSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
