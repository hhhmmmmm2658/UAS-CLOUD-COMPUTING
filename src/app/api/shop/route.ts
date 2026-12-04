import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-helpers";
import { loadDb } from "@/lib/db";

/** Public storefront catalog with real-time branch stock visibility. */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId") || "br-jkt";
    const categoryId = searchParams.get("categoryId") || "all";
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const db = await loadDb();
    const activeBranches = db.branches.filter((b) => b.isActive);
    const selectedBranch =
      activeBranches.find((b) => b.id === branchId) || activeBranches[0];
    const catMap = new Map(db.categories.map((c) => [c.id, c.name]));

    const products = db.products
      .filter((p) => {
        if (categoryId !== "all" && p.categoryId !== categoryId) return false;
        if (
          search &&
          !p.name.toLowerCase().includes(search) &&
          !p.brand.toLowerCase().includes(search) &&
          !p.specs.toLowerCase().includes(search)
        ) {
          return false;
        }
        return true;
      })
      .map((p) => {
        const stockRow = selectedBranch
          ? db.branchStocks.find(
              (s) => s.branchId === selectedBranch.id && s.productId === p.id,
            )
          : undefined;
        return {
          ...p,
          categoryName: catMap.get(p.categoryId) || "Lainnya",
          availableStock: stockRow?.quantity ?? 0,
        };
      });

    return NextResponse.json({
      products,
      categories: db.categories,
      branches: activeBranches,
      selectedBranchId: selectedBranch?.id || "",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal memuat katalog toko.";
    return jsonError(message, 500);
  }
}
