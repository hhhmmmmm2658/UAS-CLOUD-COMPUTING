import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "./auth";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase";
import type {
  Branch,
  BranchStock,
  Category,
  DatabaseSchema,
  Order,
  OrderChannel,
  OrderItem,
  OrderStatus,
  Product,
  Role,
  StockChangeType,
  StockLog,
  UserProfile,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "auratech.json");

function daysAgoIso(days: number, hourOffset = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

export function buildSeedData(): DatabaseSchema {
  const branches: Branch[] = [
    {
      id: "br-jkt",
      code: "JKT-01",
      name: "AuraTech Flagship Jakarta",
      city: "Jakarta Pusat",
      address: "Mangga Dua Mall Lt. 2 No. 18, Jakarta Pusat",
      phone: "021-6120-8899",
      isActive: true,
    },
    {
      id: "br-bdg",
      code: "BDG-02",
      name: "AuraTech Store Bandung",
      city: "Bandung",
      address: "Bandung Electronic Center (BEC) Lt. 1 Blok B-12",
      phone: "022-4205-3311",
      isActive: true,
    },
  ];

  const categories: Category[] = [
    { id: "cat-gaming", name: "Laptop Gaming", slug: "laptop-gaming" },
    { id: "cat-ultrabook", name: "Ultrabook & Kerja", slug: "ultrabook-kerja" },
    {
      id: "cat-business",
      name: "Laptop Bisnis & Creator",
      slug: "laptop-bisnis-creator",
    },
  ];

  const products: Product[] = [
    {
      id: "prd-1",
      sku: "LPT-ASUS-001",
      brand: "ASUS ROG",
      name: "ASUS ROG Zephyrus G14 OLED",
      specs: "Ryzen 9 8945HS • RTX 4060 8GB • 16GB RAM • 1TB SSD • 14\" 120Hz",
      warranty: "2 Tahun Resmi ASUS ID",
      categoryId: "cat-gaming",
      price: 26999000,
      imageUrl: "/api/placeholder?sku=LPT-ASUS-001&label=ROG+Zephyrus+G14&bg=1e1b4b",
      minStockAlert: 5,
      createdAt: daysAgoIso(30),
    },
    {
      id: "prd-2",
      sku: "LPT-APL-002",
      brand: "Apple",
      name: 'Apple MacBook Air 13" M3',
      specs: 'Apple M3 8-Core • 16GB Unified • 512GB SSD • 13.6" Liquid Retina',
      warranty: "1 Tahun Resmi Apple Indonesia",
      categoryId: "cat-ultrabook",
      price: 17499000,
      imageUrl: "/api/placeholder?sku=LPT-APL-002&label=MacBook+Air+M3&bg=0f172a",
      minStockAlert: 6,
      createdAt: daysAgoIso(28),
    },
    {
      id: "prd-3",
      sku: "LPT-LNV-003",
      brand: "Lenovo",
      name: "Lenovo ThinkPad X1 Carbon G12",
      specs: 'Intel Core Ultra 7 • 32GB LPDDR5x • 1TB SSD • 14" 2.8K OLED',
      warranty: "3 Tahun Premier Support",
      categoryId: "cat-business",
      price: 28500000,
      imageUrl: "/api/placeholder?sku=LPT-LNV-003&label=ThinkPad+X1+G12&bg=312e81",
      minStockAlert: 4,
      createdAt: daysAgoIso(25),
    },
    {
      id: "prd-4",
      sku: "LPT-ACR-004",
      brand: "Acer",
      name: "Acer Nitro V 15 Gaming",
      specs: 'Intel Core i5-13420H • RTX 4050 6GB • 16GB DDR5 • 512GB SSD • 144Hz',
      warranty: "2 Tahun Resmi Acer ID",
      categoryId: "cat-gaming",
      price: 12999000,
      imageUrl: "/api/placeholder?sku=LPT-ACR-004&label=Acer+Nitro+V15&bg=064e3b",
      minStockAlert: 6,
      createdAt: daysAgoIso(22),
    },
    {
      id: "prd-5",
      sku: "LPT-HP-005",
      brand: "HP",
      name: "HP Pavilion Aero 13 Featherlight",
      specs: "Ryzen 7 8840U • 16GB RAM • 512GB SSD • 990g Magnesium Body",
      warranty: "2 Tahun Resmi HP + ADP",
      categoryId: "cat-ultrabook",
      price: 11499000,
      imageUrl: "/api/placeholder?sku=LPT-HP-005&label=HP+Pavilion+Aero&bg=0c4a6e",
      minStockAlert: 6,
      createdAt: daysAgoIso(20),
    },
    {
      id: "prd-6",
      sku: "LPT-MSI-006",
      brand: "MSI",
      name: "MSI Prestige 14 AI Evo",
      specs: "Intel Core Ultra 7 155H • 16GB DDR5 • 1TB SSD • Thunderbolt 4",
      warranty: "2 Tahun Resmi MSI ID",
      categoryId: "cat-business",
      price: 16299000,
      imageUrl: "/api/placeholder?sku=LPT-MSI-006&label=MSI+Prestige+14&bg=334155",
      minStockAlert: 5,
      createdAt: daysAgoIso(18),
    },
  ];

  const users: UserProfile[] = [
    {
      id: "usr-admin",
      fullName: "Raka Pratama (CEO)",
      email: "ceo@auracommerce.id",
      passwordHash: hashPassword("admin123"),
      role: "super_admin",
      branchId: null,
      isActive: true,
      createdAt: daysAgoIso(45),
    },
  ];

  const stockMatrix: Record<string, Record<string, number>> = {
    "br-jkt": {
      "prd-1": 14,
      "prd-2": 22,
      "prd-3": 9,
      "prd-4": 4, // Low stock alert
      "prd-5": 18,
      "prd-6": 11,
    },
    "br-bdg": {
      "prd-1": 8,
      "prd-2": 5, // Low stock alert
      "prd-3": 6,
      "prd-4": 12,
      "prd-5": 15,
      "prd-6": 3, // Low stock alert
    },
  };

  const branchStocks: BranchStock[] = [];
  for (const branch of branches) {
    for (const product of products) {
      branchStocks.push({
        id: `stk-${branch.id}-${product.id}`,
        branchId: branch.id,
        productId: product.id,
        quantity: stockMatrix[branch.id]?.[product.id] ?? 10,
        updatedAt: daysAgoIso(1),
      });
    }
  }

  const seedOrderSpecs: Array<{
    num: string;
    branchId: string;
    customerName: string;
    channel: OrderChannel;
    status: OrderStatus;
    daysAgo: number;
    items: Array<{ productId: string; qty: number }>;
  }> = [
    {
      num: "ORD-2026-0101",
      branchId: "br-jkt",
      customerName: "Budi Santoso",
      channel: "Website",
      status: "Selesai",
      daysAgo: 12,
      items: [{ productId: "prd-2", qty: 1 }],
    },
    {
      num: "ORD-2026-0102",
      branchId: "br-bdg",
      customerName: "Clarissa Tan",
      channel: "Shopee",
      status: "Selesai",
      daysAgo: 10,
      items: [{ productId: "prd-4", qty: 1 }],
    },
    {
      num: "ORD-2026-0103",
      branchId: "br-jkt",
      customerName: "Hendrik Gunawan",
      channel: "Tokopedia",
      status: "Selesai",
      daysAgo: 9,
      items: [{ productId: "prd-1", qty: 1 }],
    },
    {
      num: "ORD-2026-0104",
      branchId: "br-jkt",
      customerName: "PT Kreatif Digital Nusantara",
      channel: "Offline",
      status: "Selesai",
      daysAgo: 7,
      items: [{ productId: "prd-3", qty: 2 }],
    },
    {
      num: "ORD-2026-0105",
      branchId: "br-bdg",
      customerName: "Rizky Ramadhan",
      channel: "Offline",
      status: "Selesai",
      daysAgo: 6,
      items: [{ productId: "prd-5", qty: 1 }],
    },
    {
      num: "ORD-2026-0106",
      branchId: "br-jkt",
      customerName: "Maya Lestari",
      channel: "Website",
      status: "Dikirim",
      daysAgo: 4,
      items: [{ productId: "prd-6", qty: 1 }],
    },
    {
      num: "ORD-2026-0107",
      branchId: "br-bdg",
      customerName: "Farhan Hakim",
      channel: "Website",
      status: "Selesai",
      daysAgo: 3,
      items: [{ productId: "prd-2", qty: 1 }],
    },
    {
      num: "ORD-2026-0108",
      branchId: "br-bdg",
      customerName: "Dewi Anggraini",
      channel: "Tokopedia",
      status: "Diproses",
      daysAgo: 2,
      items: [{ productId: "prd-5", qty: 1 }],
    },
    {
      num: "ORD-2026-0109",
      branchId: "br-jkt",
      customerName: "Kevin Saputra",
      channel: "Website",
      status: "Selesai",
      daysAgo: 1,
      items: [{ productId: "prd-1", qty: 1 }],
    },
    {
      num: "ORD-2026-0110",
      branchId: "br-bdg",
      customerName: "Amanda Putri",
      channel: "Offline",
      status: "Pending",
      daysAgo: 0,
      items: [{ productId: "prd-4", qty: 1 }],
    },
  ];

  const productMap = new Map(products.map((p) => [p.id, p]));
  const orders: Order[] = [];
  const stockLogs: StockLog[] = [];

  seedOrderSpecs.forEach((spec, idx) => {
    const items: OrderItem[] = spec.items.map((entry, itemIdx) => {
      const p = productMap.get(entry.productId)!;
      return {
        id: `oi-${idx}-${itemIdx}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        quantity: entry.qty,
        unitPrice: p.price,
        subtotal: p.price * entry.qty,
      };
    });
    const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
    const orderId = `ord-${idx + 1}`;
    orders.push({
      id: orderId,
      orderNumber: spec.num,
      branchId: spec.branchId,
      customerName: spec.customerName,
      channel: spec.channel,
      status: spec.status,
      totalAmount,
      receiptImageUrl: "",
      items,
      createdBy: "usr-admin",
      createdByName: "Raka Pratama (CEO)",
      createdAt: daysAgoIso(spec.daysAgo, 11 + (idx % 6)),
    });

    items.forEach((item, itemIdx) => {
      stockLogs.push({
        id: `log-seed-${idx}-${itemIdx}`,
        branchId: spec.branchId,
        productId: item.productId,
        userId: "usr-admin",
        userName: "Raka Pratama (CEO)",
        changeType: "OUT",
        quantityChange: -item.quantity,
        note: `Order ${spec.num} (${spec.channel})`,
        createdAt: daysAgoIso(spec.daysAgo, 11 + (idx % 6)),
      });
    });
  });

  stockLogs.push({
    id: "log-seed-restock-1",
    branchId: "br-jkt",
    productId: "prd-2",
    userId: "usr-admin",
    userName: "Raka Pratama (CEO)",
    changeType: "IN",
    quantityChange: 10,
    note: "Restock MacBook Air M3 dari distributor resmi",
    createdAt: daysAgoIso(2, 9),
  });

  return {
    users,
    branches,
    categories,
    products,
    branchStocks,
    orders,
    stockLogs,
  };
}

function readLocalDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedData();
    writeLocalDb(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  return JSON.parse(raw) as DatabaseSchema;
}

function writeLocalDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

function assertSupabaseSuccess(
  error: { code?: string; message: string } | null,
  operation: string,
): void {
  if (error) {
    const code = error.code ? ` (${error.code})` : "";
    throw new Error(`Supabase ${operation} failed${code}: ${error.message}`);
  }
}

async function seedSupabaseIfNeeded(): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const existingResult = await sb.from("branches").select("id").limit(1);
  assertSupabaseSuccess(existingResult.error, "checking seed data");
  if (existingResult.data && existingResult.data.length > 0) return;

  const seed = buildSeedData();
  const branchesResult = await sb.from("branches").insert(
    seed.branches.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      address: b.address,
      phone: b.phone,
      is_active: b.isActive,
    })),
  );
  assertSupabaseSuccess(branchesResult.error, "seeding branches");

  const categoriesResult = await sb.from("categories").insert(seed.categories);
  assertSupabaseSuccess(categoriesResult.error, "seeding categories");

  const usersResult = await sb.from("users_profile").insert(
    seed.users.map((u) => ({
      id: u.id,
      full_name: u.fullName,
      email: u.email,
      password_hash: u.passwordHash,
      role: u.role,
      branch_id: u.branchId,
      is_active: u.isActive,
      created_at: u.createdAt,
    })),
  );
  assertSupabaseSuccess(usersResult.error, "seeding users");

  const productsResult = await sb.from("products").insert(
    seed.products.map((p) => ({
      id: p.id,
      sku: p.sku,
      brand: p.brand,
      name: p.name,
      specs: p.specs,
      warranty: p.warranty,
      category_id: p.categoryId,
      price: p.price,
      image_url: p.imageUrl,
      min_stock_alert: p.minStockAlert,
      created_at: p.createdAt,
    })),
  );
  assertSupabaseSuccess(productsResult.error, "seeding products");

  const stocksResult = await sb.from("branch_stocks").insert(
    seed.branchStocks.map((s) => ({
      id: s.id,
      branch_id: s.branchId,
      product_id: s.productId,
      quantity: s.quantity,
      updated_at: s.updatedAt,
    })),
  );
  assertSupabaseSuccess(stocksResult.error, "seeding branch stocks");

  const ordersResult = await sb.from("orders").insert(
    seed.orders.map((o) => ({
      id: o.id,
      order_number: o.orderNumber,
      branch_id: o.branchId,
      customer_name: o.customerName,
      channel: o.channel,
      status: o.status,
      total_amount: o.totalAmount,
      receipt_image_url: o.receiptImageUrl,
      created_by: o.createdBy,
      created_by_name: o.createdByName,
      created_at: o.createdAt,
    })),
  );
  assertSupabaseSuccess(ordersResult.error, "seeding orders");

  const allItems = seed.orders.flatMap((o) =>
    o.items.map((i) => ({
      id: i.id,
      order_id: o.id,
      product_id: i.productId,
      product_name: i.productName,
      sku: i.sku,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      subtotal: i.subtotal,
    })),
  );
  if (allItems.length > 0) {
    const itemsResult = await sb.from("order_items").insert(allItems);
    assertSupabaseSuccess(itemsResult.error, "seeding order items");
  }
  const logsResult = await sb.from("stock_logs").insert(
    seed.stockLogs.map((l) => ({
      id: l.id,
      branch_id: l.branchId,
      product_id: l.productId,
      user_id: l.userId,
      user_name: l.userName,
      change_type: l.changeType,
      quantity_change: l.quantityChange,
      note: l.note,
      created_at: l.createdAt,
    })),
  );
  assertSupabaseSuccess(logsResult.error, "seeding stock logs");
}

let supabaseLegacyCleaned = false;

async function cleanupLegacySupabaseRows(): Promise<void> {
  if (supabaseLegacyCleaned) return;
  const sb = getSupabaseAdmin();
  if (!sb) return;
  supabaseLegacyCleaned = true;

  // Remove legacy Manager/Staff users and extra regional seed branches (SBY-03, MDN-04)
  await sb
    .from("users_profile")
    .delete()
    .in("role", ["branch_manager", "staff"]);

  const extraBranchIds = ["br-sby", "br-mdn"];
  await sb
    .from("orders")
    .delete()
    .in("id", ["ord-3", "ord-5", "ord-8"])
    .in("branch_id", extraBranchIds);

  const { error: delBranchErr } = await sb
    .from("branches")
    .delete()
    .in("id", extraBranchIds);

  if (delBranchErr) {
    // Fallback if user-created orders reference those branches
    await sb
      .from("branches")
      .update({ is_active: false })
      .in("id", extraBranchIds);
  }

  // Remove non-laptop accessories (Logitech mouse, Keychron keyboard, Accessories category)
  const nonLaptopIds = ["prd-7", "prd-8"];
  await sb
    .from("order_items")
    .delete()
    .in("product_id", nonLaptopIds)
    .like("order_id", "ord-%");
  await sb.from("products").delete().in("id", nonLaptopIds);
  await sb.from("categories").delete().eq("id", "cat-acc");
}

function encodeOrderReceiptMeta(o: Order): string {
  const paymentMethod = o.paymentMethod?.trim() || "";
  const shippingAddress = o.shippingAddress?.trim() || "";
  const paidAmount = typeof o.paidAmount === "number" ? o.paidAmount : undefined;
  const paymentStatus = o.paymentStatus?.trim() || "";
  const receiptImageUrl = o.receiptImageUrl?.trim() || "";
  if (!paymentMethod && !shippingAddress && paidAmount === undefined && !paymentStatus) {
    return receiptImageUrl;
  }
  return `meta:${JSON.stringify({
    paymentMethod,
    shippingAddress,
    paidAmount,
    paymentStatus,
    receiptImageUrl,
  })}`;
}

function decodeOrderReceiptMeta(raw: string | null | undefined): {
  paymentMethod: string;
  shippingAddress: string;
  paidAmount?: number;
  paymentStatus: string;
  receiptImageUrl: string;
} {
  const val = raw || "";
  if (val.startsWith("meta:")) {
    try {
      const parsed = JSON.parse(val.slice(5)) as {
        paymentMethod?: string;
        shippingAddress?: string;
        paidAmount?: number;
        paymentStatus?: string;
        receiptImageUrl?: string;
      };
      return {
        paymentMethod: parsed.paymentMethod || "",
        shippingAddress: parsed.shippingAddress || "",
        paidAmount:
          typeof parsed.paidAmount === "number" ? parsed.paidAmount : undefined,
        paymentStatus: parsed.paymentStatus || "",
        receiptImageUrl: parsed.receiptImageUrl || "",
      };
    } catch {
      // Fallback to raw string if malformed
    }
  }
  return {
    paymentMethod: "",
    shippingAddress: "",
    paidAmount: undefined,
    paymentStatus: "",
    receiptImageUrl: val,
  };
}

/** Load complete database snapshot from Supabase (if configured) or local JSON. */
export async function loadDb(): Promise<DatabaseSchema> {
  if (!isSupabaseConfigured()) {
    return readLocalDb();
  }
  const sb = getSupabaseAdmin()!;
  await seedSupabaseIfNeeded();
  await cleanupLegacySupabaseRows();

  const [
    branchesRes,
    categoriesRes,
    usersRes,
    productsRes,
    stocksRes,
    ordersRes,
    itemsRes,
    logsRes,
  ] = await Promise.all([
    sb.from("branches").select("*"),
    sb.from("categories").select("*"),
    sb.from("users_profile").select("*"),
    sb.from("products").select("*"),
    sb.from("branch_stocks").select("*"),
    sb.from("orders").select("*"),
    sb.from("order_items").select("*"),
    sb.from("stock_logs").select("*"),
  ]);

  assertSupabaseSuccess(branchesRes.error, "loading branches");
  assertSupabaseSuccess(categoriesRes.error, "loading categories");
  assertSupabaseSuccess(usersRes.error, "loading users");
  assertSupabaseSuccess(productsRes.error, "loading products");
  assertSupabaseSuccess(stocksRes.error, "loading branch stocks");
  assertSupabaseSuccess(ordersRes.error, "loading orders");
  assertSupabaseSuccess(itemsRes.error, "loading order items");
  assertSupabaseSuccess(logsRes.error, "loading stock logs");

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of itemsRes.data || []) {
    const list = itemsByOrder.get(row.order_id) || [];
    list.push({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      sku: row.sku,
      quantity: Number(row.quantity),
      unitPrice: Number(row.unit_price),
      subtotal: Number(row.subtotal),
    });
    itemsByOrder.set(row.order_id, list);
  }

  return {
    branches: (branchesRes.data || []).map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      city: b.city,
      address: b.address,
      phone: b.phone,
      isActive: Boolean(b.is_active),
    })),
    categories: (categoriesRes.data || []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    })),
    users: (usersRes.data || []).map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      passwordHash: u.password_hash,
      role: u.role as Role,
      branchId: u.branch_id,
      isActive: Boolean(u.is_active),
      createdAt: u.created_at,
    })),
    products: (productsRes.data || []).map((p) => ({
      id: p.id,
      sku: p.sku,
      brand: p.brand,
      name: p.name,
      specs: p.specs,
      warranty: p.warranty,
      categoryId: p.category_id,
      price: Number(p.price),
      imageUrl: p.image_url,
      minStockAlert: Number(p.min_stock_alert),
      createdAt: p.created_at,
    })),
    branchStocks: (stocksRes.data || []).map((s) => ({
      id: s.id,
      branchId: s.branch_id,
      productId: s.product_id,
      quantity: Number(s.quantity),
      updatedAt: s.updated_at,
    })),
    orders: (ordersRes.data || []).map((o) => {
      const meta = decodeOrderReceiptMeta(o.receipt_image_url);
      return {
        id: o.id,
        orderNumber: o.order_number,
        branchId: o.branch_id,
        customerName: o.customer_name,
        shippingAddress: meta.shippingAddress,
        paymentMethod: meta.paymentMethod,
        paidAmount: meta.paidAmount,
        paymentStatus: meta.paymentStatus,
        channel: o.channel as OrderChannel,
        status: o.status as OrderStatus,
        totalAmount: Number(o.total_amount),
        receiptImageUrl: meta.receiptImageUrl,
        items: itemsByOrder.get(o.id) || [],
        createdBy: o.created_by || "",
        createdByName: o.created_by_name || "",
        createdAt: o.created_at,
      };
    }),
    stockLogs: (logsRes.data || []).map((l) => ({
      id: l.id,
      branchId: l.branch_id,
      productId: l.product_id,
      userId: l.user_id || "",
      userName: l.user_name || "",
      changeType: l.change_type as StockChangeType,
      quantityChange: Number(l.quantity_change),
      note: l.note || "",
      createdAt: l.created_at,
    })),
  };
}

/** Persist updated database snapshot locally or sync to Supabase. */
export async function saveDb(
  data: DatabaseSchema,
  ops?: {
    upsertProducts?: Product[];
    deleteProductId?: string;
    upsertBranches?: Branch[];
    deleteBranchId?: string;
    upsertStocks?: BranchStock[];
    insertLogs?: StockLog[];
    upsertOrders?: Order[];
    deleteOrderId?: string;
    upsertUsers?: UserProfile[];
    deleteUserId?: string;
  },
): Promise<void> {
  if (!isSupabaseConfigured()) {
    writeLocalDb(data);
    return;
  }

  const sb = getSupabaseAdmin()!;
  if (ops?.upsertBranches?.length) {
    const result = await sb.from("branches").upsert(
      ops.upsertBranches.map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name,
        city: b.city,
        address: b.address,
        phone: b.phone,
        is_active: b.isActive,
      })),
    );
    assertSupabaseSuccess(result.error, "saving branches");
  }
  if (ops?.deleteBranchId) {
    const result = await sb
      .from("branches")
      .delete()
      .eq("id", ops.deleteBranchId);
    assertSupabaseSuccess(result.error, "deleting branch");
  }
  if (ops?.upsertProducts?.length) {
    const result = await sb.from("products").upsert(
      ops.upsertProducts.map((p) => ({
        id: p.id,
        sku: p.sku,
        brand: p.brand,
        name: p.name,
        specs: p.specs,
        warranty: p.warranty,
        category_id: p.categoryId,
        price: p.price,
        image_url: p.imageUrl,
        min_stock_alert: p.minStockAlert,
        created_at: p.createdAt,
      })),
    );
    assertSupabaseSuccess(result.error, "saving products");
  }
  if (ops?.deleteProductId) {
    const result = await sb
      .from("products")
      .delete()
      .eq("id", ops.deleteProductId);
    assertSupabaseSuccess(result.error, "deleting product");
  }
  if (ops?.upsertStocks?.length) {
    const result = await sb.from("branch_stocks").upsert(
      ops.upsertStocks.map((s) => ({
        id: s.id,
        branch_id: s.branchId,
        product_id: s.productId,
        quantity: s.quantity,
        updated_at: s.updatedAt,
      })),
    );
    assertSupabaseSuccess(result.error, "saving branch stocks");
  }
  if (ops?.insertLogs?.length) {
    const result = await sb.from("stock_logs").insert(
      ops.insertLogs.map((l) => ({
        id: l.id,
        branch_id: l.branchId,
        product_id: l.productId,
        user_id: l.userId,
        user_name: l.userName,
        change_type: l.changeType,
        quantity_change: l.quantityChange,
        note: l.note,
        created_at: l.createdAt,
      })),
    );
    assertSupabaseSuccess(result.error, "saving stock logs");
  }
  if (ops?.upsertOrders?.length) {
    const result = await sb.from("orders").upsert(
      ops.upsertOrders.map((o) => ({
        id: o.id,
        order_number: o.orderNumber,
        branch_id: o.branchId,
        customer_name: o.customerName,
        channel: o.channel,
        status: o.status,
        total_amount: o.totalAmount,
        receipt_image_url: encodeOrderReceiptMeta(o),
        created_by: o.createdBy,
        created_by_name: o.createdByName,
        created_at: o.createdAt,
      })),
    );
    assertSupabaseSuccess(result.error, "saving orders");
    const items = ops.upsertOrders.flatMap((o) =>
      o.items.map((i) => ({
        id: i.id,
        order_id: o.id,
        product_id: i.productId,
        product_name: i.productName,
        sku: i.sku,
        quantity: i.quantity,
        unit_price: i.unitPrice,
        subtotal: i.subtotal,
      })),
    );
    if (items.length > 0) {
      const itemsResult = await sb.from("order_items").upsert(items);
      assertSupabaseSuccess(itemsResult.error, "saving order items");
    }
  }
  if (ops?.deleteOrderId) {
    const result = await sb.from("orders").delete().eq("id", ops.deleteOrderId);
    assertSupabaseSuccess(result.error, "deleting order");
  }
  if (ops?.upsertUsers?.length) {
    const result = await sb.from("users_profile").upsert(
      ops.upsertUsers.map((u) => ({
        id: u.id,
        full_name: u.fullName,
        email: u.email,
        password_hash: u.passwordHash,
        role: u.role,
        branch_id: u.branchId,
        is_active: u.isActive,
        created_at: u.createdAt,
      })),
    );
    assertSupabaseSuccess(result.error, "saving users");
  }
  if (ops?.deleteUserId) {
    const result = await sb
      .from("users_profile")
      .delete()
      .eq("id", ops.deleteUserId);
    assertSupabaseSuccess(result.error, "deleting user");
  }
}

/** Generate a short prefixed unique identifier. */
export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/** Determine accessible branch scope for a user role. */
export function resolveAllowedBranchId(
  user: Pick<UserProfile, "role" | "branchId">,
  requestedBranchId?: string | null,
): string | null {
  if (user.role === "super_admin") {
    return requestedBranchId && requestedBranchId !== "all"
      ? requestedBranchId
      : null;
  }
  return user.branchId;
}

/** Adjust or set stock for a product in a branch and append an audit log entry. */
export function applyStockMutation(
  db: DatabaseSchema,
  params: {
    branchId: string;
    productId: string;
    userId: string;
    userName: string;
    changeType: StockChangeType;
    quantity: number;
    note: string;
  },
): { stock: BranchStock; log: StockLog } {
  const { branchId, productId, userId, userName, changeType, quantity, note } =
    params;
  let stock = db.branchStocks.find(
    (s) => s.branchId === branchId && s.productId === productId,
  );
  const now = new Date().toISOString();

  if (!stock) {
    stock = {
      id: makeId("stk"),
      branchId,
      productId,
      quantity: 0,
      updatedAt: now,
    };
    db.branchStocks.push(stock);
  }

  let delta = 0;
  if (changeType === "IN") {
    delta = Math.abs(quantity);
    stock.quantity += delta;
  } else if (changeType === "OUT") {
    delta = -Math.abs(quantity);
    if (stock.quantity + delta < 0) {
      throw new Error("Stok cabang tidak mencukupi untuk pengurangan ini.");
    }
    stock.quantity += delta;
  } else {
    if (quantity < 0) {
      throw new Error("Jumlah stok tidak boleh negatif.");
    }
    delta = quantity - stock.quantity;
    stock.quantity = quantity;
  }

  stock.updatedAt = now;
  const log: StockLog = {
    id: makeId("log"),
    branchId,
    productId,
    userId,
    userName,
    changeType,
    quantityChange: delta,
    note,
    createdAt: now,
  };
  db.stockLogs.unshift(log);
  return { stock, log };
}
