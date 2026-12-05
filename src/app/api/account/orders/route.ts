import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-helpers";
import { loadDb } from "@/lib/db";

export async function GET() {
  const auth = await requireApiAuth(["customer"]);
  if (auth instanceof NextResponse) return auth;

  const db = await loadDb();
  const branchNames = new Map(db.branches.map((branch) => [branch.id, branch.name]));
  const orders = db.orders
    .filter((order) => order.createdBy === auth.user.id)
    .map((order) => ({
      ...order,
      branchName: branchNames.get(order.branchId) || order.branchId,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ orders });
}
