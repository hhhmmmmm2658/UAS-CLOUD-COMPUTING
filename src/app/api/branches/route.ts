import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, jsonError, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, makeId, saveDb } from "@/lib/db";

export async function GET() {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const db = await loadDb();
  const branches = db.branches.map((branch) => {
    const totalUnits = db.branchStocks
      .filter((s) => s.branchId === branch.id)
      .reduce((sum, s) => sum + s.quantity, 0);
    const totalOrders = db.orders.filter(
      (o) => o.branchId === branch.id && o.status !== "Batal",
    ).length;
    const totalRevenue = db.orders
      .filter((o) => o.branchId === branch.id && o.status !== "Batal")
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      ...branch,
      totalUnits,
      totalOrders,
      totalRevenue,
    };
  });

  return NextResponse.json({ branches });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["super_admin"]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      code?: string;
      name?: string;
      city?: string;
      address?: string;
      phone?: string;
    };

    const code = body.code?.trim().toUpperCase();
    const name = body.name?.trim();
    const city = body.city?.trim();
    const address = body.address?.trim() || "-";
    const phone = body.phone?.trim() || "-";

    if (!code || !name || !city) {
      return jsonError("Kode, nama cabang, dan kota wajib diisi.", 400);
    }

    const db = await loadDb();
    if (db.branches.some((b) => b.code.toUpperCase() === code)) {
      return jsonError(`Kode cabang ${code} sudah ada.`, 409);
    }

    const branch = {
      id: makeId("br"),
      code,
      name,
      city,
      address,
      phone,
      isActive: true,
    };
    db.branches.push(branch);

    const now = new Date().toISOString();
    const newStocks = db.products.map((product) => ({
      id: makeId("stk"),
      branchId: branch.id,
      productId: product.id,
      quantity: 0,
      updatedAt: now,
    }));
    db.branchStocks.push(...newStocks);

    await saveDb(db, {
      upsertBranches: [branch],
      upsertStocks: newStocks,
    });

    return NextResponse.json({ branch }, { status: 201 });
  } catch {
    return jsonError("Gagal menambah cabang.", 400);
  }
}
