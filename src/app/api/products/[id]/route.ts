import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireApiAuth } from "@/lib/api-helpers";
import { applyStockMutation, loadDb, saveDb } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAuth(["super_admin", "branch_manager"]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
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
      stockBranchId?: string;
      stockQuantity?: number;
    };

    const db = await loadDb();
    const product = db.products.find((p) => p.id === id);
    if (!product) {
      return jsonError("Produk tidak ditemukan.", 404);
    }

    if (body.sku !== undefined) {
      const nextSku = body.sku.trim().toUpperCase();
      if (!nextSku) return jsonError("SKU tidak boleh kosong.", 400);
      if (
        db.products.some(
          (p) => p.id !== id && p.sku.toUpperCase() === nextSku,
        )
      ) {
        return jsonError(`SKU ${nextSku} sudah dipakai produk lain.`, 409);
      }
      product.sku = nextSku;
    }
    if (body.brand !== undefined && body.brand.trim()) {
      product.brand = body.brand.trim();
    }
    if (body.name !== undefined) {
      const nextName = body.name.trim();
      if (!nextName) return jsonError("Nama produk tidak boleh kosong.", 400);
      product.name = nextName;
    }
    if (body.specs !== undefined) {
      product.specs = body.specs.trim();
    }
    if (body.warranty !== undefined && body.warranty.trim()) {
      product.warranty = body.warranty.trim();
    }
    if (body.categoryId !== undefined) {
      product.categoryId = body.categoryId;
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0) {
        return jsonError("Harga harus lebih dari 0.", 400);
      }
      product.price = price;
    }
    if (body.minStockAlert !== undefined) {
      const min = Number(body.minStockAlert);
      if (Number.isFinite(min) && min >= 0) product.minStockAlert = min;
    }
    if (body.imageUrl !== undefined && body.imageUrl.trim()) {
      product.imageUrl = body.imageUrl.trim();
    }

    const hasStockBranch = body.stockBranchId !== undefined;
    const hasStockQuantity = body.stockQuantity !== undefined;
    if (hasStockBranch !== hasStockQuantity) {
      return jsonError("Cabang dan jumlah stok harus diisi bersama.", 400);
    }

    let updatedStock:
      | ReturnType<typeof applyStockMutation>["stock"]
      | undefined;
    let stockLog: ReturnType<typeof applyStockMutation>["log"] | undefined;
    if (hasStockBranch && hasStockQuantity) {
      const branchId = body.stockBranchId!;
      const quantity = Number(body.stockQuantity);
      if (!db.branches.some((branch) => branch.id === branchId)) {
        return jsonError("Cabang stok tidak ditemukan.", 404);
      }
      if (
        auth.user.role === "branch_manager" &&
        branchId !== auth.user.branchId
      ) {
        return jsonError(
          "Manager hanya dapat mengubah stok cabangnya sendiri.",
          403,
        );
      }
      if (!Number.isInteger(quantity) || quantity < 0) {
        return jsonError("Jumlah stok harus bilangan bulat minimal 0.", 400);
      }

      const mutation = applyStockMutation(db, {
        branchId,
        productId: product.id,
        userId: auth.user.id,
        userName: auth.user.fullName,
        changeType: "ADJUST",
        quantity,
        note: `Perubahan stok dari edit produk ${product.sku}`,
      });
      updatedStock = mutation.stock;
      stockLog = mutation.log;
    }

    await saveDb(db, {
      upsertProducts: [product],
      upsertStocks: updatedStock ? [updatedStock] : [],
      insertLogs: stockLog ? [stockLog] : [],
    });
    return NextResponse.json({ product });
  } catch {
    return jsonError("Gagal memperbarui produk.", 400);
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
  if (!db.products.some((p) => p.id === id)) {
    return jsonError("Produk tidak ditemukan.", 404);
  }

  db.products = db.products.filter((p) => p.id !== id);
  db.branchStocks = db.branchStocks.filter((s) => s.productId !== id);
  await saveDb(db, { deleteProductId: id });

  return NextResponse.json({ ok: true });
}
