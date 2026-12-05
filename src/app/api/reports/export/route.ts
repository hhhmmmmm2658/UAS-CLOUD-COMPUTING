import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, requireApiAuth } from "@/lib/api-helpers";
import { loadDb, resolveAllowedBranchId } from "@/lib/db";

function escapeCsv(val: string | number): string {
  const str = String(val ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(ADMIN_ROLES);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "orders";
  const branchIdFilter = resolveAllowedBranchId(
    auth.user,
    searchParams.get("branchId"),
  );

  const db = await loadDb();
  const branchMap = new Map(db.branches.map((b) => [b.id, b]));
  const productMap = new Map(db.products.map((p) => [p.id, p]));

  const lines: string[] = [];
  let filename = "auratech-report.csv";

  if (type === "inventory") {
    filename = `auratech-stok-${new Date().toISOString().slice(0, 10)}.csv`;
    lines.push(
      "Kode Cabang,Nama Cabang,SKU,Brand,Nama Unit,Stok Saat Ini,Minimum Alert,Status",
    );
    for (const s of db.branchStocks) {
      if (branchIdFilter && s.branchId !== branchIdFilter) continue;
      const b = branchMap.get(s.branchId);
      const p = productMap.get(s.productId);
      if (!b || !p) continue;
      const status = s.quantity <= p.minStockAlert ? "KRITIS" : "AMAN";
      lines.push(
        [
          b.code,
          b.name,
          p.sku,
          p.brand,
          p.name,
          s.quantity,
          p.minStockAlert,
          status,
        ]
          .map(escapeCsv)
          .join(","),
      );
    }
  } else {
    filename = `auratech-penjualan-${new Date().toISOString().slice(0, 10)}.csv`;
    lines.push(
      "No Order,Tanggal,Cabang,Pelanggan,Kanal,Status,Jumlah Unit,Total (IDR)",
    );
    for (const o of db.orders) {
      if (branchIdFilter && o.branchId !== branchIdFilter) continue;
      const b = branchMap.get(o.branchId);
      const totalQty = o.items.reduce((sum, item) => sum + item.quantity, 0);
      lines.push(
        [
          o.orderNumber,
          o.createdAt.slice(0, 10),
          b?.name || o.branchId,
          o.customerName,
          o.channel,
          o.status,
          totalQty,
          o.totalAmount,
        ]
          .map(escapeCsv)
          .join(","),
      );
    }
  }

  const csvBody = `\uFEFF${lines.join("\r\n")}`;
  return new NextResponse(csvBody, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
