import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, jsonError, requireApiAuth } from "@/lib/api-helpers";
import { applyStockMutation, loadDb, saveDb } from "@/lib/db";
import type { BranchStock, OrderStatus, StockLog } from "@/lib/types";

const VALID_STATUSES: OrderStatus[] = [
  "Pending",
  "Diproses",
  "Dikirim",
  "Selesai",
  "Batal",
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      status?: OrderStatus;
      receiptImageUrl?: string;
    };

    const db = await loadDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) {
      return jsonError("Order tidak ditemukan.", 404);
    }

    if (
      auth.user.role !== "super_admin" &&
      auth.user.branchId !== order.branchId
    ) {
      return jsonError("Anda hanya dapat mengubah order cabang sendiri.", 403);
    }

    const mutatedStocks: BranchStock[] = [];
    const newLogs: StockLog[] = [];

    if (body.status !== undefined) {
      if (!VALID_STATUSES.includes(body.status)) {
        return jsonError("Status order tidak valid.", 400);
      }

      const prevStatus = order.status;
      const nextStatus = body.status;

      if (prevStatus !== "Batal" && nextStatus === "Batal") {
        for (const item of order.items) {
          const { stock, log } = applyStockMutation(db, {
            branchId: order.branchId,
            productId: item.productId,
            userId: auth.user.id,
            userName: auth.user.fullName,
            changeType: "IN",
            quantity: item.quantity,
            note: `Pembatalan ${order.orderNumber} (Stok kembali)`,
          });
          mutatedStocks.push(stock);
          newLogs.push(log);
        }
      } else if (prevStatus === "Batal" && nextStatus !== "Batal") {
        for (const item of order.items) {
          const { stock, log } = applyStockMutation(db, {
            branchId: order.branchId,
            productId: item.productId,
            userId: auth.user.id,
            userName: auth.user.fullName,
            changeType: "OUT",
            quantity: item.quantity,
            note: `Re-aktivasi ${order.orderNumber}`,
          });
          mutatedStocks.push(stock);
          newLogs.push(log);
        }
      }
      order.status = nextStatus;
    }

    if (body.receiptImageUrl !== undefined) {
      order.receiptImageUrl = body.receiptImageUrl.trim();
    }

    await saveDb(db, {
      upsertOrders: [order],
      upsertStocks: mutatedStocks,
      insertLogs: newLogs,
    });
    return NextResponse.json({ order });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memperbarui order.";
    return jsonError(message, 400);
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
  if (!db.orders.some((o) => o.id === id)) {
    return jsonError("Order tidak ditemukan.", 404);
  }

  db.orders = db.orders.filter((o) => o.id !== id);
  await saveDb(db, { deleteOrderId: id });
  return NextResponse.json({ ok: true });
}
