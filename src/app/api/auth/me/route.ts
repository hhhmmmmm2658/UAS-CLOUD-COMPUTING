import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-helpers";
import { loadDb } from "@/lib/db";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth instanceof NextResponse) return auth;

  const db = await loadDb();
  const branch = auth.user.branchId
    ? db.branches.find((b) => b.id === auth.user.branchId) || null
    : null;

  return NextResponse.json({
    user: auth.user,
    branch,
  });
}
