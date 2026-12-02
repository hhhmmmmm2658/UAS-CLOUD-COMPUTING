import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, saveDb } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      code?: string;
      name?: string;
      city?: string;
      address?: string;
      phone?: string;
      isActive?: boolean;
    };

    const db = await loadDb();
    const branch = db.branches.find((b) => b.id === id);
    if (!branch) {
      return jsonError("Cabang tidak ditemukan.", 404);
    }

    if (body.code !== undefined) branch.code = body.code.trim().toUpperCase();
    if (body.name !== undefined) branch.name = body.name.trim();
    if (body.city !== undefined) branch.city = body.city.trim();
    if (body.address !== undefined) branch.address = body.address.trim();
    if (body.phone !== undefined) branch.phone = body.phone.trim();
    if (body.isActive !== undefined) branch.isActive = Boolean(body.isActive);

    await saveDb(db, { upsertBranches: [branch] });
    return NextResponse.json({ branch });
  } catch {
    return jsonError("Gagal memperbarui data cabang.", 400);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const db = await loadDb();
  if (!db.branches.some((b) => b.id === id)) {
    return jsonError("Cabang tidak ditemukan.", 404);
  }

  db.branches = db.branches.filter((b) => b.id !== id);
  db.branchStocks = db.branchStocks.filter((s) => s.branchId !== id);
  await saveDb(db, { deleteBranchId: id });

  return NextResponse.json({ ok: true });
}
