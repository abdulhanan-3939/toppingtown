// ── User & Auth ───────────────────────────────────────────────────────────────

export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'CASHIER' | 'WAITER' | 'CHEF' | 'DELIVERY_RIDER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
}

// ── Menu ─────────────────────────────────────────────────────────────────────

export interface MenuCategory {
  id: string;
  name: string;
  icon?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { items: number };
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  categoryId: string;
  category?: { id: string; name: string; color?: string };
  isAvailable: boolean;
  isFeatured: boolean;
  isCustomizable: boolean;
  preparationTime: number;
  tags: string[];
}

export interface MenuAddOn {
  id: string;
  name: string;
  price: number;
  category: string;
}

// ── Orders ────────────────────────────────────────────────────────────────────

export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'COMPLETED' | 'CANCELLED';

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  notes?: string;
  customizations?: Record<string, string>;
  addOns?: { addOn: MenuAddOn; quantity: number }[];
}

export interface Order {
  id: string;
  orderNumber: string;
  type: OrderType;
  status: OrderStatus;
  tableId?: string;
  table?: { id: string; number: number; name: string };
  customerId?: string;
  customer?: { id: string; name: string; phone: string };
  cashierId?: string;
  subtotal: number;
  discount: number;
  discountType?: string;
  tax: number;
  total: number;
  notes?: string;
  source: string;
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  items: OrderItem[];
  payment?: Payment;
  delivery?: Delivery;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  menuItem: MenuItem;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  customizations?: Record<string, string>;
}

// ── Tables ────────────────────────────────────────────────────────────────────

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';

export interface RestaurantTable {
  id: string;
  number: number;
  name: string;
  capacity: number;
  section: string;
  status: TableStatus;
  posX: number;
  posY: number;
  orders?: Order[];
}

// ── Payment ───────────────────────────────────────────────────────────────────

export type PaymentMethod = 'CASH' | 'CARD' | 'ONLINE' | 'WALLET' | 'SPLIT';

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: number;
  change: number;
  reference?: string;
  invoiceNumber: string;
  pdfPath?: string;
  processedAt: string;
}

// ── Delivery ──────────────────────────────────────────────────────────────────

export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'PICKED_UP' | 'ON_THE_WAY' | 'DELIVERED' | 'FAILED';

export interface Delivery {
  id: string;
  orderId: string;
  riderId?: string;
  rider?: { id: string; name: string; phone?: string };
  status: DeliveryStatus;
  deliveryAddress: string;
  estimatedMinutes: number;
  deliveryFee: number;
  pickedUpAt?: string;
  deliveredAt?: string;
  createdAt: string;
}

// ── Customer ──────────────────────────────────────────────────────────────────

export type LoyaltyTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  loyaltyAccount?: { tier: LoyaltyTier; totalPoints: number };
}

// ── Inventory ─────────────────────────────────────────────────────────────────

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  minStock: number;
  costPerUnit: number;
  isLowStock: boolean;
  supplier?: { id: string; name: string };
}

export interface Supplier {
  id: string;
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardStats {
  todaySales: { revenue: number; orders: number };
  activeOrders: number;
  kitchenQueue: number;
  pendingDeliveries: number;
  totalCustomers: number;
  topItems: Array<{ menuItemId: string; menuItem?: MenuItem; _sum: { quantity: number; totalPrice: number } }>;
  recentOrders: Order[];
  salesByHour: Array<{ hour: number; revenue: number; count: number }>;
  paymentBreakdown: Array<{ method: PaymentMethod; _sum: { amount: number }; _count: number }>;
  inventoryAlerts: InventoryItem[];
}

// ── API Responses ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: { total: number; page: number; limit: number };
}
