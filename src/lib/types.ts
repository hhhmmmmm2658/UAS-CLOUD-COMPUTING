export type Role = "super_admin" | "branch_manager" | "staff" | "customer";

export type OrderChannel = "Website" | "Shopee" | "Tokopedia" | "Offline";

export type OrderStatus =
  | "Pending"
  | "Diproses"
  | "Dikirim"
  | "Selesai"
  | "Batal";

export type StockChangeType = "IN" | "OUT" | "ADJUST";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  branchId: string | null;
  isActive: boolean;
  createdAt: string;
}

export type PublicUser = Omit<UserProfile, "passwordHash">;

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  sku: string;
  brand: string;
  name: string;
  specs: string;
  warranty: string;
  categoryId: string;
  price: number;
  imageUrl: string;
  minStockAlert: number;
  createdAt: string;
}

export interface BranchStock {
  id: string;
  branchId: string;
  productId: string;
  quantity: number;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  branchId: string;
  customerName: string;
  shippingAddress?: string;
  paymentMethod?: string;
  paidAmount?: number;
  paymentStatus?: string;
  channel: OrderChannel;
  status: OrderStatus;
  totalAmount: number;
  receiptImageUrl: string;
  items: OrderItem[];
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface StockLog {
  id: string;
  branchId: string;
  productId: string;
  userId: string;
  userName: string;
  changeType: StockChangeType;
  quantityChange: number;
  note: string;
  createdAt: string;
}

export interface DatabaseSchema {
  users: UserProfile[];
  branches: Branch[];
  categories: Category[];
  products: Product[];
  branchStocks: BranchStock[];
  orders: Order[];
  stockLogs: StockLog[];
}
