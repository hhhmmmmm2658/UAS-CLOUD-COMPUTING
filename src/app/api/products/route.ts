import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, jsonError, requireApiAuth } from "@/lib/api-helpers";
import {
  loadDb,
  makeId,
  resolveAllowedBranchId,
  saveDb,
} from "@/lib/db";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") || "").trim().toLowerCase();
  const categoryId = searchParams.get("categoryId") || "";
  const branchScope = resolveAllowedBranchId(
    auth.user,
    searchParams.get("branchId"),
  );

  const db = await loadDb();
  const catMap = new Map(db.categories.map((c) => [c.id, c.name]));

  const products = db.products
    .filter((p) => {
      if (categoryId && categoryId !== "all" && p.categoryId !== categoryId) {
        return false;
      }
      if (
        search &&
        !p.name.toLowerCase().includes(search) &&
        !p.sku.toLowerCase().includes(search) &&
        !p.brand.toLowerCase().includes(search) &&
        !p.specs.toLowerCase().includes(search)
      ) {
        return false;
      }
      return true;
    })
    .map((p) => {
      const stocks = db.branchStocks.filter(
        (s) =>
          s.productId === p.id && (!branchScope || s.branchId === branchScope),
      );
      const totalStock = stocks.reduce((sum, s) => sum + s.quantity, 0);
      return {
        ...p,
        categoryName: catMap.get(p.categoryId) || "Lainnya",
        totalStock,
        branchStocks: stocks.map((stock) => ({
          branchId: stock.branchId,
          quantity: stock.quantity,
        })),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    products,
    categories: db.categories,
    branches: db.branches.filter(
      (branch) => branch.isActive && (!branchScope || branch.id === branchScope),
    ),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["super_admin", "branch_manager"]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = (await req.json()) as {
      sku?: string;
      brand?: string;
      name?: string;
      specs?: string;
      warranty?: string;
      categoryId?: string;
      price?: number;
      imageUrl?: string;
      minStockAlert?: number;
    };

    const sku = body.sku?.trim().toUpperCase();
    const brand = body.brand?.trim() || "AuraTech";
    const name = body.name?.trim();
    const specs = body.specs?.trim() || "";
    const warranty = body.warranty?.trim() || "1 Tahun Resmi";
    const categoryId = body.categoryId?.trim();
    const price = Number(body.price);
    const minStockAlert = Number(body.minStockAlert ?? 5);

    if (!sku || !name || !categoryId || !Number.isFinite(price) || price <= 0) {
      return jsonError(
        "SKU, nama unit, kategori, dan harga (> 0) wajib diisi.",
        400,
      );
    }

    const db = await loadDb();
    if (db.products.some((p) => p.sku.toUpperCase() === sku)) {
      return jsonError(`SKU ${sku} sudah terdaftar.`, 409);
    }

    const now = new Date().toISOString();
    const product = {
      id: makeId("prd"),
      sku,
      brand,
      name,
      specs,
      warranty,
      categoryId,
      price,
      imageUrl:
        body.imageUrl?.trim() ||
        `/api/placeholder?sku=${encodeURIComponent(sku)}&label=${encodeURIComponent(name.slice(0, 18))}&bg=0f172a`,
      minStockAlert:
        Number.isFinite(minStockAlert) && minStockAlert >= 0
          ? minStockAlert
          : 5,
      createdAt: now,
    };

    db.products.unshift(product);
    const newStocks = db.branches.map((branch) => ({
      id: makeId("stk"),
      branchId: branch.id,
      productId: product.id,
      quantity: 0,
      updatedAt: now,
    }));
    db.branchStocks.push(...newStocks);

    await saveDb(db, {
      upsertProducts: [product],
      upsertStocks: newStocks,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return jsonError("Gagal membuat produk baru.", 400);
  }
}
