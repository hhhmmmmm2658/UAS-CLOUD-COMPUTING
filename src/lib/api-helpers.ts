import { NextResponse } from "next/server";
import { getSessionPayload, toPublicUser } from "./auth";
import { loadDb } from "./db";
import type { PublicUser, Role } from "./types";

export const ADMIN_ROLES: Role[] = [
  "super_admin",
  "branch_manager",
  "staff",
];

export interface AuthContext {
  user: PublicUser;
}

/** Return JSON error response with consistent shape. */
export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Authenticate current request and optionally enforce allowed roles. */
export async function requireApiAuth(
  allowedRoles?: Role[],
): Promise<AuthContext | NextResponse> {
  const session = await getSessionPayload();
  if (!session) {
    return jsonError("Sesi tidak valid atau telah berakhir. Silakan login.", 401);
  }
  const db = await loadDb();
  const user = db.users.find((u) => u.id === session.userId && u.isActive);
  if (!user) {
    return jsonError("Akun tidak ditemukan atau nonaktif.", 401);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return jsonError("Akses ditolak: peran Anda tidak memiliki izin.", 403);
  }
  return { user: toPublicUser(user) };
}
