import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, jsonError, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, resolveAllowedBranchId } from "@/lib/db";
import { createTransactionalOrder } from "@/lib/order-service";
import type { OrderChannel } from "@/lib/types";

const CHANNELS: OrderChannel[] = ["Website", "Shopee", "Tokopedia", "Offline"];

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const branchIdFilter = resolveAllowedBranchId(
    auth.user,
    searchParams.get("branchId"),
  );
  const statusFilter = searchParams.get("status") || "all";
  const channelFilter = searchParams.get("channel") || "all";
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  const db = await loadDb();
  const branchMap = new Map(db.branches.map((b) => [b.id, b]));

  const orders = db.orders
    .filter((o) => {
      if (branchIdFilter && o.branchId !== branchIdFilter) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (channelFilter !== "all" && o.channel !== channelFilter) return false;
      if (
        search &&
        !o.orderNumber.toLowerCase().includes(search) &&
        !o.customerName.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    })
    .map((o) => ({
      ...o,
      branchName: branchMap.get(o.branchId)?.name || o.branchId,
      branchCode: branchMap.get(o.branchId)?.code || "",
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    orders,
    branches: db.branches,
    products: db.products,
    branchStocks: db.branchStocks,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      branchId?: string;
      customerName?: string;
      shippingAddress?: string;
      paymentMethod?: string;
      channel?: OrderChannel;
      receiptImageUrl?: string;
      items?: Array<{ productId: string; quantity: number }>;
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
      return jsonError(
        "Anda hanya dapat membuat transaksi untuk cabang Anda sendiri.",
        403,
      );
    }

    const customerName = body.customerName?.trim();
    const channel =
      body.channel && CHANNELS.includes(body.channel) ? body.channel : "Website";
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!branchId || !customerName || rawItems.length === 0) {
      return jsonError(
        "Cabang, nama pelanggan, dan minimal 1 item produk wajib diisi.",
        400,
      );
    }

    const db = await loadDb();
    const order = await createTransactionalOrder(db, {
      branchId,
      customerName,
      shippingAddress: body.shippingAddress,
      paymentMethod: body.paymentMethod,
      channel,
      receiptImageUrl: body.receiptImageUrl,
      items: rawItems,
      createdBy: auth.user.id,
      createdByName: auth.user.fullName,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat order baru.";
    return jsonError(message, 409);
  }
}
