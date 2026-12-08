import { api } from './client';
import type {
  AdminLogEntry, AdminOrderDetail, Category, ChatMessage, CustomerChatConversation, CustomerChatMessages,
  DashboardData, LoginResponse, ManagedUser, OwnerChatConversation, OwnerChatMessages,
  Paginated, PaginatedLogs, PaginatedOrders, PaginatedUsers, PublicShop, PublicShopDetail, ShopDetail, ShopListItem, ShopStatus,
  StaffCategory, StaffDashboardData, StaffNotificationsResponse, StaffOrderDetail, StaffOrdersResponse,
  StaffProductsResponse, StaffProfileResponse, StaffShop, StaffStockMovementsResponse,
} from './types';

export const authApi = {
  login: (body: { email: string; password: string }) => api.post<LoginResponse>('/auth/login', body).then((r) => r.data),
  ownerLogin: (body: { email: string; password: string }) => api.post<any>('/auth/login', body).then((r) => r.data),
  register: (body: any) => api.post<any>('/auth/register-owner', body).then((r) => r.data),
  registerCustomer: (body: { name: string; email: string; phone: string; password: string; confirmPassword: string }) =>
    api.post<any>('/auth/register-customer', body).then((r) => r.data),
  forgotPassword: (body: { email: string }) => api.post<any>('/auth/forgot-password', body).then((r) => r.data),
  googleLogin: (body: { idToken: string }) => api.post<any>('/auth/google', body).then((r) => r.data),
  me: () => api.get<any>('/auth/me').then((r) => r.data),
  updateMe: (body: { name?: string; phone?: string }) => api.patch<any>('/auth/me', body).then((r) => r.data),
};

export const publicShopsApi = {
  list: (params: { q?: string; page?: number; limit?: number }) =>
    api.get<Paginated<PublicShop>>('/public/shops', { params }).then((r) => r.data),
  detail: (slug: string) => api.get<PublicShopDetail>(`/public/shops/${slug}`).then((r) => r.data),
};

export const shopsApi = {
  list: (params: { status?: ShopStatus; q?: string; page?: number; limit?: number }) =>
    api.get<Paginated<ShopListItem>>('/admin/shops', { params }).then((r) => r.data as unknown as Paginated<ShopListItem>),
  detail: (id: string) => api.get<ShopDetail>(`/admin/shops/${id}`).then((r) => r.data),
  approve: (id: string) => api.patch<ShopListItem>(`/admin/shops/${id}/approve`).then((r) => r.data),
  reject: (id: string, reason: string) => api.patch<ShopListItem>(`/admin/shops/${id}/reject`, { reason }).then((r) => r.data),
  updateStatus: (id: string, status: 'aktif' | 'nonaktif', reason?: string) =>
    api.patch<ShopListItem>(`/admin/shops/${id}/status`, { status, ...(reason ? { reason } : {}) }).then((r) => r.data),
};

export const categoriesApi = {
  list: (q?: string) => api.get<Category[]>('/admin/categories', { params: q ? { q } : undefined }).then((r) => r.data),
  create: (name: string) => api.post<Category>('/admin/categories', { name }).then((r) => r.data),
  update: (id: string, body: { name?: string; isActive?: boolean }) => api.patch<Category>(`/admin/categories/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/admin/categories/${id}`).then(() => undefined),
};

export const dashboardApi = {
  get: (range: 7 | 30) => api.get<DashboardData>('/admin/dashboard', { params: { range } }).then((r) => r.data),
};

export const customerChatApi = {
  conversations: () =>
    api.get<CustomerChatConversation[]>('/customer/chat/conversations').then((r) => r.data),
  start: (shopSlug: string) =>
    api.post<CustomerChatConversation>(`/customer/chat/shops/${shopSlug}/conversation`).then((r) => r.data),
  messages: (conversationId: string) =>
    api.get<CustomerChatMessages>(`/customer/chat/conversations/${conversationId}/messages`).then((r) => r.data),
  send: (conversationId: string, body: string) =>
    api.post<ChatMessage>(`/customer/chat/conversations/${conversationId}/messages`, { body }).then((r) => r.data),
};

export const customerOrdersApi = {
  create: (body: {
    shopSlug: string
    items: Array<{ productId: string; quantity: number }>
    fulfillment?: 'ambil' | 'antar'
    address?: string
    note?: string
    paymentMethod?: string
  }) => api.post<any>('/orders', body).then((r) => r.data),
  getMine: (id: string) => api.get<any>(`/orders/me/${id}`).then((r) => r.data),
};

export const ordersApi = {
  list: (params: any) => api.get<PaginatedOrders>('/admin/orders', { params }).then((r) => r.data as unknown as PaginatedOrders),
  detail: (id: string) => api.get<AdminOrderDetail>(`/admin/orders/${id}`).then((r) => r.data),
};

export const usersApi = {
  list: (params: any) => api.get<PaginatedUsers>('/admin/users', { params }).then((r) => r.data as unknown as PaginatedUsers),
  updateStatus: (id: string, isActive: boolean, reason?: string) => api.patch<ManagedUser>(`/admin/users/${id}/status`, { isActive, ...(reason ? { reason } : {}) }).then((r) => r.data),
};

export const logsApi = {
  list: (params: any) => api.get<PaginatedLogs>('/admin/logs', { params }).then((r) => r.data as unknown as PaginatedLogs),
};

export const ownerApi = {
  me: () => api.get<any>('/owner/me').then((r) => r.data),
  dashboard: (range: '7d' | '30d') => api.get<any>('/owner/dashboard', { params: { range } }).then((r) => r.data),
  shop: () => api.get<any>('/owner/shop').then((r) => r.data),
  updateShop: (body: any) => api.patch<any>('/owner/shop', body).then((r) => r.data),
  resubmitShop: (body: any) => api.post<any>('/owner/shop/resubmit', body).then((r) => r.data),

  products: (params?: any) => api.get<any>('/owner/products', { params }).then((r) => r.data),
  productDetail: (id: string) => api.get<any>(`/owner/products/${id}`).then((r) => r.data),
  createProduct: (body: any) => api.post<any>('/owner/products', body).then((r) => r.data),
  updateProduct: (id: string, body: any) => api.patch<any>(`/owner/products/${id}`, body).then((r) => r.data),
  adjustProductStock: (id: string, body: any) => api.patch<any>(`/owner/products/${id}/stock`, body).then((r) => r.data),
  deleteProduct: (id: string) => api.delete<any>(`/owner/products/${id}`).then((r) => r.data),

  orders: (params?: any) => api.get<any>('/owner/orders', { params }).then((r) => r.data),
  orderDetail: (id: string) => api.get<any>(`/owner/orders/${id}`).then((r) => r.data),
  createManualOrder: (body: any) => api.post<any>('/owner/orders/manual', body).then((r) => r.data),
  createPosOrder: (body: any) => api.post<any>('/owner/pos/orders', body).then((r) => r.data),
  updateOrderStatus: (id: string, body: any) => api.patch<any>(`/owner/orders/${id}/status`, body).then((r) => r.data),

  finance: (params?: any) => api.get<any>('/owner/finance', { params }).then((r) => r.data),
  createFinance: (body: any) => api.post<any>('/owner/finance', body).then((r) => r.data),
  updateFinance: (id: string, body: any) => api.patch<any>(`/owner/finance/${id}`, body).then((r) => r.data),
  deleteFinance: (id: string) => api.delete<any>(`/owner/finance/${id}`).then((r) => r.data),

  staff: () => api.get<any>('/owner/staff').then((r) => r.data),
  staffDetail: (id: string) => api.get<any>(`/owner/staff/${id}`).then((r) => r.data),
  createStaff: (body: any) => api.post<any>('/owner/staff', body).then((r) => r.data),
  updateStaff: (id: string, body: any) => api.patch<any>(`/owner/staff/${id}`, body).then((r) => r.data),
  updateStaffStatus: (id: string, body: any) => api.patch<any>(`/owner/staff/${id}/status`, body).then((r) => r.data),
  resetStaffPassword: (id: string) => api.post<any>(`/owner/staff/${id}/reset-password`).then((r) => r.data),

  reports: (params?: any) => api.get<any>('/owner/reports', { params }).then((r) => r.data),

  chatConversations: () =>
    api.get<OwnerChatConversation[]>('/owner/chat/conversations').then((r) => r.data),
  chatMessages: (conversationId: string) =>
    api.get<OwnerChatMessages>(`/owner/chat/conversations/${conversationId}/messages`).then((r) => r.data),
  sendChatMessage: (conversationId: string, body: string) =>
    api.post<ChatMessage>(`/owner/chat/conversations/${conversationId}/messages`, { body }).then((r) => r.data),
};

export const staffApi = {
  dashboard: () => api.get<StaffDashboardData>('/staff/dashboard').then((r) => r.data),
  shop: () => api.get<StaffShop>('/staff/shop').then((r) => r.data),
  categories: () => api.get<StaffCategory[]>('/staff/categories').then((r) => r.data),
  products: (params?: any) => api.get<StaffProductsResponse>('/staff/products', { params }).then((r) => r.data),
  product: (id: string) => api.get<StaffProductsResponse['data'][number]>(`/staff/products/${id}`).then((r) => r.data),
  stockMovements: (id: string, params?: any) =>
    api.get<StaffStockMovementsResponse>(`/staff/products/${id}/stock-movements`, { params }).then((r) => r.data),
  adjustStock: (id: string, body: { quantityDelta: number; reason: string; note?: string }) =>
    api.post(`/staff/products/${id}/stock-adjustments`, body).then((r) => r.data),
  orders: (params?: any) => api.get<StaffOrdersResponse>('/staff/orders', { params }).then((r) => r.data),
  order: (id: string) => api.get<StaffOrderDetail>(`/staff/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id: string, body: { status: string; reason?: string }) =>
    api.patch<StaffOrderDetail>(`/staff/orders/${id}/status`, body).then((r) => r.data),
  notifications: (params?: any) =>
    api.get<StaffNotificationsResponse>('/staff/notifications', { params }).then((r) => r.data),
  markNotificationRead: (id: string) => api.patch(`/staff/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch<{ updated: number }>('/staff/notifications/read-all').then((r) => r.data),
  profile: () => api.get<StaffProfileResponse>('/staff/profile').then((r) => r.data),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    api.patch<{ message: string }>('/staff/profile/password', body).then((r) => r.data),
};

export type { AdminLogEntry };