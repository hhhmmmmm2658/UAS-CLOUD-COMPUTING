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
  const search = (searchParams.get("search") || "").trim().toLowerCase();
  const onlyLow = searchParams.get("onlyLow") === "true";

  const db = await loadDb();
  const branchMap = new Map(db.branches.map((b) => [b.id, b]));
  const productMap = new Map(db.products.map((p) => [p.id, p]));
  const catMap = new Map(db.categories.map((c) => [c.id, c.name]));

  const stocks = db.branchStocks
    .filter((s) => !branchIdFilter || s.branchId === branchIdFilter)
    .map((s) => {
      const product = productMap.get(s.productId);
      const branch = branchMap.get(s.branchId);
      if (!product || !branch) return null;
      const isLow = s.quantity <= product.minStockAlert;
      return {
        id: s.id,
        branchId: branch.id,
        branchCode: branch.code,
        branchName: branch.name,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        categoryName: catMap.get(product.categoryId) || "Lainnya",
        imageUrl: product.imageUrl,
        quantity: s.quantity,
        minStockAlert: product.minStockAlert,
        isLow,
        updatedAt: s.updatedAt,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .filter((item) => {
      if (onlyLow && !item.isLow) return false;
      if (
        search &&
        !item.productName.toLowerCase().includes(search) &&
        !item.sku.toLowerCase().includes(search) &&
        !item.branchName.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => Number(b.isLow) - Number(a.isLow) || a.quantity - b.quantity);

  const logs = db.stockLogs
    .filter((l) => !branchIdFilter || l.branchId === branchIdFilter)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 40)
    .map((l) => ({
      ...l,
      branchCode: branchMap.get(l.branchId)?.code || "",
      branchName: branchMap.get(l.branchId)?.name || "",
      productName: productMap.get(l.productId)?.name || "",
      sku: productMap.get(l.productId)?.sku || "",
    }));

  return NextResponse.json({
    stocks,
    logs,
    branches: db.branches,
    products: db.products,
  });
}
