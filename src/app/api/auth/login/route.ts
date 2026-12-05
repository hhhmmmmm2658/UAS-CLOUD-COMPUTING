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
  let body: {
    email?: string;
    password?: string;
    portal?: "admin" | "customer";
  };
  try {
    body = (await req.json()) as {
      email?: string;
      password?: string;
      portal?: "admin" | "customer";
    };
  } catch {
    return jsonError("Permintaan login tidak valid.", 400);
  }

  const email = body.email?.trim().toLowerCase();
  const password = body.password || "";
  const portal = body.portal || "admin";

  if (!email || !password || !["admin", "customer"].includes(portal)) {
    return jsonError("Email dan password wajib diisi.", 400);
  }

  const db = await loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return jsonError("Email atau password salah.", 401);
  }
  if (
    (portal === "customer" && user.role !== "customer") ||
    (portal === "admin" && user.role === "customer")
  ) {
    return jsonError(
      portal === "customer"
        ? "Akun ini bukan akun pelanggan. Gunakan portal admin."
        : "Akun ini bukan akun admin/staf. Gunakan portal pelanggan.",
      403,
    );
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
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
