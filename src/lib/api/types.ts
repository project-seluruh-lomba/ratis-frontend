export type AdminUser = { id: string; name: string; email: string; role: string; isActive?: boolean };
export type LoginResponse = {
  accessToken: string;
  user: AdminUser & { staffRole?: string | null };
  shop?: { id: string; name: string; slug?: string; status: ShopStatus; statusReason?: string | null };
};
export type ShopStatus = 'pending' | 'aktif' | 'ditolak' | 'nonaktif';
export type ShopOwner = { id: string; name: string; email: string; isActive?: boolean };
export type ShopListItem = {
  id: string; name: string; slug: string; description?: string | null; phone?: string | null; address?: string | null;
  nib?: string | null; photoUrl?: string | null; status: ShopStatus; statusReason?: string | null;
  verifiedAt?: string | null; createdAt: string; owner: ShopOwner;
};
export type ShopHistory = { id: string; fromStatus: ShopStatus | null; toStatus: ShopStatus; reason?: string | null; changedBy?: { id: string; name: string } | null; createdAt: string };
export type ShopStaff = { id: string; name: string; email: string; role: string; isActive: boolean; createdAt: string };
export type ShopProduct = { id: string; name: string; price: number; stock: number; isActive: boolean; category: { id: string; name: string }; createdAt: string };
export type ShopDetail = ShopListItem & {
  summary: {
    productCount: number;
    orderCount: number;
    revenue: number;
    lastOrderAt: string | null;
  };
  staff: ShopStaff[];
  products: ShopProduct[];
  statusHistory: ShopHistory[];
};
export type Category = { id: string; name: string; slug: string; isActive: boolean; productCount: number; createdAt: string };
export type DashboardData = {
  shops: { pending: number; aktif: number; ditolak: number; nonaktif: number; total: number };
  totalOrders: number; completedOrders: number; omzet: number;
  trend: { date: string; orders: number; omzet: number }[];
  pendingUmkm: { id: string; name: string; slug: string; ownerName: string; createdAt: string }[];
  topShops: { shopId: string; name: string; slug: string; ownerName: string; omzet: number; completedOrders: number }[];
};
export type Paginated<T> = { data: T[]; meta: { page: number; limit: number; total: number } };

export type PublicShop = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  photoUrl: string | null;
  productCount: number;
};

export type PublicShopProduct = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  category?: { id: string; name: string; slug: string } | null;
  imageUrl?: string | null;
  originalPrice?: number | null;
  discountPercent?: number | null;
  minStock?: number | null;
  stockUnit?: string | null;
};

export type PublicShopDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  address?: string | null;
  photoUrl?: string | null;
  phone?: string | null;
  products: PublicShopProduct[];
};

export type ChatLastMessage = {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
};

export type ChatMessage = ChatLastMessage & { conversationId: string };

export type ChatShopRef = {
  id: string;
  name: string;
  slug: string;
  photoUrl: string | null;
  address?: string | null;
  status?: ShopStatus;
};

export type ChatUserRef = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
};

export type CustomerChatConversation = {
  id: string;
  shop: ChatShopRef;
  lastMessage: ChatLastMessage | null;
  unreadCount: number;
  lastMessageAt: string;
};

export type OwnerChatConversation = {
  id: string;
  customer: ChatUserRef;
  lastMessage: ChatLastMessage | null;
  unreadCount: number;
  lastMessageAt: string;
};

export type CustomerChatMessages = {
  conversation: { id: string; shop: ChatShopRef };
  messages: ChatMessage[];
};

export type OwnerChatMessages = {
  conversation: { id: string; customer: ChatUserRef; shop: ChatShopRef };
  messages: ChatMessage[];
};

export type OrderStatus = 'pending' | 'diproses' | 'selesai' | 'dibatalkan';

export type AdminOrderListItem = {
  id: string;
  code: string;
  shopId: string;
  shopName: string;
  shopSlug: string | null;
  shopOwner: string;
  shopNib: string | null;
  shopPhone: string | null;
  shopAddress: string | null;
  customerId: string;
  customerName: string;
  total: number;
  status: OrderStatus;
  createdAt: string;
};

export type AdminOrderSummary = {
  count: number;
  totalValue: number;
  statusCounts: Record<OrderStatus, number>;
};

export type PaginatedOrders = {
  data: AdminOrderListItem[];
  meta: { page: number; limit: number; total: number };
  summary: AdminOrderSummary;
};

export type AdminOrderItem = {
  id: string;
  name: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
};

export type AdminOrderHistory = {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: { id: string; name: string } | null;
  createdAt: string;
};

export type AdminOrderDetail = {
  id: string;
  code: string;
  shop: {
    id: string;
    name: string;
    slug: string;
    nib: string | null;
    phone: string | null;
    address: string | null;
    ownerName: string;
    ownerEmail: string;
  };
  customer: { id: string; name: string };
  items: AdminOrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string;
  statusHistory: AdminOrderHistory[];
};

export type ManagedUserRole = 'ADMIN' | 'OWNER' | 'STAFF' | 'CUSTOMER';

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: ManagedUserRole;
  isActive: boolean;
  createdAt: string;
  shopId: string | null;
  shopName: string | null;
  shopSlug: string | null;
  phone: string | null;
};

export type UserSummary = {
  total: number;
  roles: Record<ManagedUserRole, number>;
  inactive: number;
  activeAdmins: number;
};

export type PaginatedUsers = {
  data: ManagedUser[];
  meta: { page: number; limit: number; total: number };
  summary: UserSummary;
};

export type AdminLogEntry = {
  id: string;
  admin: { id: string; name: string; email: string };
  action: string;
  targetType: string;
  targetId: string;
  targetName: string | null;
  targetMeta: string | null;
  reason: string | null;
  createdAt: string;
};

export type LogSummary = {
  total: number;
  todayCount: number;
  todayAdmins: number;
};

export type PaginatedLogs = {
  data: AdminLogEntry[];
  meta: { page: number; limit: number; total: number };
  summary: LogSummary;
};

export type OwnerApiUser = { id: string; name: string; email: string; role: string; isActive: boolean; phone?: string | null };
export type OwnerApiShop = {
  id: string; name: string; slug: string; description?: string | null; phone?: string | null; email?: string | null;
  address?: string | null; addressNote?: string | null; nib?: string | null; photoUrl?: string | null; status: ShopStatus;
  statusReason?: string | null; verifiedAt?: string | null; createdAt?: string; updatedAt?: string; operationalHours?: any; profileData?: any;
};
export type OwnerDashboardData = {
  shop: OwnerApiShop;
  summary: { omzet: number; completedOrders: number; activeOrders: number; lowStockCount: number };
  trend: { label: string; omzet: number }[];
  topProducts: any[];
  ordersNeedingAction: any[];
  lowStockItems: any[];
  notifications: { id: string; title: string; message: string; time: string; to: string }[];
};
export type OwnerProductsResponse = { data: any[]; meta?: { page: number; limit: number; total: number } };
export type OwnerOrdersResponse = { data: any[]; meta?: { page: number; limit: number; total: number }; summary?: any };
export type OwnerFinanceResponse = { data: any[]; meta?: { page: number; limit: number; total: number }; summary?: any };
export type OwnerStaffResponse = { data: any[]; summary?: { total: number; active: number; quota: number } };
export type OwnerReportsResponse = { data: any };

export type StaffLoginResponse = {
  accessToken: string;
  user: { id: string; name: string; email: string; role: 'STAFF'; staffRole?: string | null };
  shop: { id: string; name: string; slug: string; status: ShopStatus; statusReason?: string | null };
};

export type StaffStatusCounts = Record<OrderStatus | 'semua', number>;

export type StaffOrderItem = {
  id: string;
  productId: string | null;
  name: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
  note: string | null;
};

export type StaffOrder = {
  id: string;
  code: string;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  customerName: string;
  customerPhone: string;
  fulfillment: string;
  address: string | null;
  note: string | null;
  items: StaffOrderItem[];
  itemCount: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  status: OrderStatus;
  isNew: boolean;
  cancelReason: string | null;
};

export type StaffOrderHistory = {
  id: string;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  changedBy: { id: string; name: string } | null;
  createdAt: string;
};

export type StaffOrderDetail = StaffOrder & { statusHistory: StaffOrderHistory[] };

export type StaffOrdersResponse = {
  data: StaffOrder[];
  meta: { page: number; limit: number; total: number };
  summary: {
    statusCounts: StaffStatusCounts;
    averagePrepMinutes?: number | null;
    generatedAt?: string;
  };
};

export type StaffProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  categoryId: string | null;
  categorySlug: string | null;
  price: number;
  detail: string;
  description: string | null;
  stock: number;
  stockUnit: string;
  minStock: number;
  sold: number;
  soldUnit: string;
  etalase: string;
  isActive: boolean;
  favorite: boolean;
  seasonal: boolean;
  stockStatus: 'habis' | 'menipis' | 'aman';
  isLowStock: boolean;
  isOutOfStock: boolean;
  updatedAt: string;
};

export type StaffProductSummary = {
  totalProducts: number;
  totalActive: number;
  lowStock: number;
  outOfStock: number;
  safeStock: number;
  adjustmentsToday: number;
  generatedAt: string;
};

export type StaffProductsResponse = {
  data: StaffProduct[];
  meta: { page: number; limit: number; total: number };
  summary: StaffProductSummary;
};

export type StaffCategory = { id: string; name: string; slug: string; isActive: boolean };

export type StaffLowStockItem = {
  id: string;
  name: string;
  category: string;
  remaining: number;
  minimum: number;
  unit: string;
  level: 'kritis' | 'hampir';
  updatedAt: string;
};

export type StaffDashboardData = {
  shop: StaffShop & { slug: string; statusReason: string | null };
  summary: {
    pendingOrders: number;
    processingOrders: number;
    needAction: number;
    todayOrders: number;
    completedTodayOrders: number;
    lowStockCount: number;
    unreadNotifications: number;
    statusCounts: Record<OrderStatus, number>;
    generatedAt: string;
  };
  recentOrders: StaffOrder[];
  lowStockItems: StaffLowStockItem[];
};

export type StaffShop = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  addressNote?: string | null;
  nib?: string | null;
  photoUrl?: string | null;
  status: ShopStatus;
  statusReason?: string | null;
  verifiedAt?: string | null;
  operationalHours?: any;
  createdAt?: string;
  updatedAt?: string;
};

export type StaffStockMovement = {
  id: string;
  type: string;
  kind: 'stok_awal' | 'penjualan' | 'pembatalan' | 'penyesuaian';
  delta: number;
  quantityDelta: number;
  stockBefore: number;
  stockAfter: number;
  reason: string;
  note: string | null;
  actor: { id: string; name: string } | null;
  orderId: string | null;
  orderCode: string | null;
  createdAt: string;
};

export type StaffStockMovementsResponse = {
  data: StaffStockMovement[];
  meta: { page: number; limit: number; total: number };
};

export type StaffNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  data: { orderId?: string; orderCode?: string } | null;
  isRead: boolean;
  createdAt: string;
  orderId: string | null;
  orderCode: string | null;
  to: string;
};

export type StaffNotificationsResponse = {
  data: StaffNotification[];
  meta: { page: number; limit: number; total: number };
  summary: { unread: number };
};

export type StaffProfileResponse = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarColor: string | null;
    role: 'STAFF';
    staffRole: string | null;
    staffShiftId: string | null;
    staffWorkDays: string | null;
    staffBranch: string | null;
    staffLastActive: string | null;
    isActive: boolean;
    createdAt: string;
  };
  shop: {
    id: string;
    name: string;
    slug: string;
    status: ShopStatus;
    statusReason: string | null;
    createdAt: string;
  };
};
