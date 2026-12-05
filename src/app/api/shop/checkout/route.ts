import { NextRequest, NextResponse } from "next/server";
import { getSessionPayload } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { loadDb } from "@/lib/db";
import { createTransactionalOrder } from "@/lib/order-service";

/** Public e-commerce checkout endpoint that deducts branch stock atomically. */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      branchId?: string;
      customerName?: string;
      phone?: string;
      items?: Array<{ productId: string; quantity: number }>;
    };

    const branchId = body.branchId?.trim();
    const customerName = body.customerName?.trim();
    const phone = body.phone?.trim();
    const items = Array.isArray(body.items) ? body.items : [];

    if (!branchId || !customerName || items.length === 0) {
      return jsonError(
        "Cabang pengiriman, nama pembeli, dan minimal 1 unit produk wajib diisi.",
        400,
      );
    }

    const displayName = phone ? `${customerName} (${phone})` : customerName;
    const [db, session] = await Promise.all([loadDb(), getSessionPayload()]);
    const customer = session?.role === "customer"
      ? db.users.find(
          (user) =>
            user.id === session.userId &&
            user.role === "customer" &&
            user.isActive,
        )
      : undefined;
    if (session?.role === "customer" && !customer) {
      return jsonError("Akun pelanggan tidak ditemukan atau nonaktif.", 401);
    }

    const order = await createTransactionalOrder(db, {
      branchId,
      customerName: customer
        ? `${customer.fullName}${phone ? ` (${phone})` : ""}`
        : displayName,
      channel: "Website",
      items,
      createdBy: customer?.id || "public-web",
      createdByName: customer?.fullName || "Storefront Web Checkout",
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses pesanan Anda.";
    return jsonError(message, 409);
  }
}
