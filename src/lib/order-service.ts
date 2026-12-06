import {
  applyStockMutation,
  makeId,
  saveDb,
} from "./db";
import type {
  BranchStock,
  DatabaseSchema,
  Order,
  OrderChannel,
  OrderItem,
  OrderStatus,
  StockLog,
} from "./types";

/**
 * Generate the next collision-free sequential order number based on the highest
 * existing sequence number rather than array length (which shrinks on deletes).
 */
function buildNextOrderNumber(orders: Order[]): string {
  const year = new Date().getFullYear();
  let maxSeq = 100;
  const used = new Set<string>();

  for (const existing of orders) {
    used.add(existing.orderNumber);
    const match = existing.orderNumber.match(/^ORD-\d{4}-(\d+)/);
    if (match) {
      const seq = Number(match[1]);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  let seq = maxSeq + 1;
  let candidate = `ORD-${year}-${String(seq).padStart(4, "0")}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `ORD-${year}-${String(seq).padStart(4, "0")}`;
  }
  return candidate;
}

/**
 * Validate branch stock, deduct units atomically, log stock mutations,
 * and persist a new order to the active storage backend.
 */
export async function createTransactionalOrder(
  db: DatabaseSchema,
  params: {
    branchId: string;
    customerName: string;
    shippingAddress?: string;
    paymentMethod?: string;
    paidAmount?: number;
    paymentStatus?: string;
    channel: OrderChannel;
    receiptImageUrl?: string;
    items: Array<{ productId: string; quantity: number }>;
    createdBy: string;
    createdByName: string;
  },
): Promise<Order> {
  const {
    branchId,
    customerName,
    shippingAddress,
    paymentMethod,
    paidAmount,
    paymentStatus,
    channel,
    receiptImageUrl,
    items: rawItems,
    createdBy,
    createdByName,
  } = params;

  const branch = db.branches.find((b) => b.id === branchId && b.isActive);
  if (!branch) {
    throw new Error("Cabang pemroses tidak ditemukan atau sedang nonaktif.");
  }

  const consolidated = new Map<string, number>();
  for (const row of rawItems) {
    const qty = Number(row.quantity);
    if (!row.productId || !Number.isFinite(qty) || qty <= 0) {
      throw new Error("Setiap item harus memiliki produk dan jumlah > 0.");
    }
    consolidated.set(
      row.productId,
      (consolidated.get(row.productId) || 0) + qty,
    );
  }

  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const orderItems: OrderItem[] = [];

  for (const [productId, quantity] of consolidated.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      throw new Error("Produk tidak ditemukan.");
    }
    const stock = db.branchStocks.find(
      (s) => s.branchId === branchId && s.productId === productId,
    );
    const available = stock?.quantity ?? 0;
    if (available < quantity) {
      throw new Error(
        `Stok ${product.name} di ${branch.code} tersisa ${available} unit (diminta ${quantity}).`,
      );
    }
    orderItems.push({
      id: makeId("oi"),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      quantity,
      unitPrice: product.price,
      subtotal: product.price * quantity,
    });
  }

  const orderNumber = buildNextOrderNumber(db.orders);
  const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
  if (paidAmount !== undefined) {
    if (!Number.isFinite(paidAmount) || paidAmount < totalAmount) {
      throw new Error(
        `Nominal pembayaran kurang dari total tagihan (Rp ${totalAmount.toLocaleString("id-ID")}).`,
      );
    }
  }
  const now = new Date().toISOString();

  const mutatedStocks: BranchStock[] = [];
  const newLogs: StockLog[] = [];

  for (const item of orderItems) {
    const { stock, log } = applyStockMutation(db, {
      branchId,
      productId: item.productId,
      userId: createdBy,
      userName: createdByName,
      changeType: "OUT",
      quantity: item.quantity,
      note: `Order ${orderNumber} (${channel})`,
    });
    mutatedStocks.push(stock);
    newLogs.push(log);
  }

  const order: Order = {
    id: makeId("ord"),
    orderNumber,
    branchId,
    customerName,
    shippingAddress: shippingAddress?.trim() || "",
    paymentMethod: paymentMethod?.trim() || "",
    paidAmount,
    paymentStatus: paymentStatus?.trim() || "",
    channel,
    status: "Pending" as OrderStatus,
    totalAmount,
    receiptImageUrl: receiptImageUrl?.trim() || "",
    items: orderItems,
    createdBy,
    createdByName,
    createdAt: now,
  };

  db.orders.unshift(order);
  await saveDb(db, {
    upsertOrders: [order],
    upsertStocks: mutatedStocks,
    insertLogs: newLogs,
  });

  return order;
}
