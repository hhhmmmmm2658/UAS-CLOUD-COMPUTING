import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-helpers";
import { applyStockMutation, loadDb, saveDb } from "@/lib/db";
import type { StockChangeType } from "@/lib/types";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["super_admin", "branch_manager"]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      branchId?: string;
      productId?: string;
      changeType?: StockChangeType;
      quantity?: number;
      note?: string;
    };

    const branchId =
      auth.user.role === "super_admin"
        ? body.branchId
        : auth.user.branchId || body.branchId;

    if (
      auth.user.role !== "super_admin" &&
      body.branchId &&
      body.branchId !== auth.user.branchId
    ) {
      return jsonError("Manager hanya dapat mengubah stok cabangnya sendiri.", 403);
    }

    const productId = body.productId;
    const changeType = body.changeType;
    const quantity = Number(body.quantity);
    const note = body.note?.trim() || "Penyesuaian stok manual";

    if (
      !branchId ||
      !productId ||
      !changeType ||
      !["IN", "OUT", "ADJUST"].includes(changeType) ||
      !Number.isFinite(quantity)
    ) {
      return jsonError("Parameter mutasi stok tidak lengkap.", 400);
    }
    if (changeType !== "ADJUST" && quantity <= 0) {
      return jsonError("Jumlah mutasi harus lebih dari 0.", 400);
    }

    const db = await loadDb();
    const { stock, log } = applyStockMutation(db, {
      branchId,
      productId,
      userId: auth.user.id,
      userName: auth.user.fullName,
      changeType,
      quantity,
      note,
    });
    await saveDb(db, {
      upsertStocks: [stock],
      insertLogs: [log],
    });

    return NextResponse.json({ stock });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal melakukan mutasi stok.";
    return jsonError(message, 400);
  }
}
