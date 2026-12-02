import { NextRequest, NextResponse } from "next/server";
import {
  getSessionCookieName,
  signSessionToken,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { loadDb } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return jsonError("Email dan password wajib diisi.", 400);
    }

    const db = await loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return jsonError("Email atau password salah.", 401);
    }
    if (!user.isActive) {
      return jsonError("Akun Anda sedang dinonaktifkan oleh Super Admin.", 403);
    }

    const token = signSessionToken(user);
    const res = NextResponse.json({ user: toPublicUser(user) });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return jsonError("Permintaan login tidak valid.", 400);
  }
}
