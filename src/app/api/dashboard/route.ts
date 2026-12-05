import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, resolveAllowedBranchId } from "@/lib/db";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const branchIdFilter = resolveAllowedBranchId(
    auth.user,
    searchParams.get("branchId"),
  );

  const db = await loadDb();
  const branchMap = new Map(db.branches.map((b) => [b.id, b]));
  const productMap = new Map(db.products.map((p) => [p.id, p]));

  const scopedOrders = db.orders.filter(
    (o) => !branchIdFilter || o.branchId === branchIdFilter,
  );
  const validOrders = scopedOrders.filter((o) => o.status !== "Batal");

  const totalRevenue = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const activeOrdersCount = scopedOrders.filter(
    (o) =>
      o.status === "Pending" ||
      o.status === "Diproses" ||
      o.status === "Dikirim",
  ).length;
  const totalOrdersCount = validOrders.length;

  const qtyByProduct = new Map<
    string,
    { name: string; qty: number; revenue: number }
  >();
  for (const order of validOrders) {
    for (const item of order.items) {
      const existing = qtyByProduct.get(item.productId) || {
        name: item.productName,
        qty: 0,
        revenue: 0,
      };
      existing.qty += item.quantity;
      existing.revenue += item.subtotal;
      qtyByProduct.set(item.productId, existing);
    }
  }
  const topProducts = Array.from(qtyByProduct.entries())
    .map(([productId, info]) => ({ productId, ...info }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const lowStocks = db.branchStocks
    .filter((s) => !branchIdFilter || s.branchId === branchIdFilter)
    .map((s) => {
      const product = productMap.get(s.productId);
      const branch = branchMap.get(s.branchId);
      if (!product || !branch) return null;
      return {
        id: s.id,
        branchId: s.branchId,
        branchCode: branch.code,
        branchName: branch.name,
        productId: s.productId,
        sku: product.sku,
        productName: product.name,
        quantity: s.quantity,
        minStockAlert: product.minStockAlert,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .filter((item) => item.quantity <= item.minStockAlert)
    .sort((a, b) => a.quantity - b.quantity);

  const dailyTrend: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const isoDate = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    const dayOrders = validOrders.filter(
      (o) => o.createdAt.slice(0, 10) === isoDate,
    );
    dailyTrend.push({
      date: isoDate,
      label,
      revenue: dayOrders.reduce((sum, o) => sum + o.totalAmount, 0),
      orders: dayOrders.length,
    });
  }

  const branchComparison = db.branches
    .filter((b) => !branchIdFilter || b.id === branchIdFilter)
    .map((branch) => {
      const orders = db.orders.filter(
        (o) => o.branchId === branch.id && o.status !== "Batal",
      );
      const stockTotal = db.branchStocks
        .filter((s) => s.branchId === branch.id)
        .reduce((sum, s) => sum + s.quantity, 0);
      return {
        branchId: branch.id,
        code: branch.code,
        name: branch.name,
        city: branch.city,
        revenue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
        ordersCount: orders.length,
        totalUnits: stockTotal,
      };
    });

  const channelCounts = ["Website", "Shopee", "Tokopedia", "Offline"].map(
    (channel) => {
      const chOrders = validOrders.filter((o) => o.channel === channel);
      return {
        channel,
        count: chOrders.length,
        revenue: chOrders.reduce((sum, o) => sum + o.totalAmount, 0),
      };
    },
  );

  const recentOrders = scopedOrders
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)
    .map((o) => ({
      ...o,
      branchName: branchMap.get(o.branchId)?.name || o.branchId,
      branchCode: branchMap.get(o.branchId)?.code || "",
    }));

  const recentLogs = db.stockLogs
    .filter((l) => !branchIdFilter || l.branchId === branchIdFilter)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
    .map((l) => ({
      ...l,
      branchCode: branchMap.get(l.branchId)?.code || "",
      productName: productMap.get(l.productId)?.name || l.productId,
    }));

  return NextResponse.json({
    kpis: {
      totalRevenue,
      totalOrdersCount,
      activeOrdersCount,
      lowStockCount: lowStocks.length,
      totalProducts: db.products.length,
      totalBranches: db.branches.filter((b) => b.isActive).length,
      topProduct: topProducts[0] || null,
    },
    dailyTrend,
    branchComparison,
    channelCounts,
    topProducts,
    lowStocks,
    recentOrders,
    recentLogs,
    branches: db.branches,
  });
}
