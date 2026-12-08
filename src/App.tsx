import { Navigate, Route, Routes } from 'react-router-dom'
import AdminActivityLogPage from './pages/admin/AdminActivityLogPage'
import AdminLayout from './components/admin/AdminLayout'
import AdminCategoryPage from './pages/admin/AdminCategoryPage'
import AdminCategoryAddPage from './pages/admin/AdminCategoryAddPage'
import AdminCategoryEditPage from './pages/admin/AdminCategoryEditPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminMonitoringOrderPage from './pages/admin/AdminMonitoringOrderPage'
import AdminStoreAuditLogPage from './pages/admin/AdminStoreAuditLogPage'
import AdminStoreRelationPage from './pages/admin/AdminStoreRelationPage'
import AdminUmkmDetailPage from './pages/admin/AdminUmkmDetailPage'
import AdminUmkmListPage from './pages/admin/AdminUmkmListPage'
import AdminUserManagementPage from './pages/admin/AdminUserManagementPage'
import OwnerDashboardPage from './pages/owner/OwnerDashboardPage'
import OwnerFinancePage from './pages/owner/OwnerFinancePage'
import OwnerLoginPage from './pages/owner/OwnerLoginPage'
import OwnerOrderDetailPage from './pages/owner/OwnerOrderDetailPage'
import OwnerOrderListPage from './pages/owner/OwnerOrderListPage'
import OwnerChatPage from './pages/owner/OwnerChatPage'
import OwnerPosPage from './pages/owner/OwnerPosPage'
import OwnerPlaceholderPage from './pages/owner/OwnerPlaceholderPage'
import OwnerProductDetailPage from './pages/owner/OwnerProductDetailPage'
import OwnerProductFormPage from './pages/owner/OwnerProductFormPage'
import OwnerProductStockPage from './pages/owner/OwnerProductStockPage'
import OwnerReportPage from './pages/owner/OwnerReportPage'
import OwnerRegisterPage from './pages/owner/OwnerRegisterPage'
import OwnerStorefrontPreviewPage from './pages/owner/OwnerStorefrontPreviewPage'
import KelolaStafPage from './pages/owner/KelolaStafPage'
import OwnerStaffDetailPage from './pages/owner/OwnerStaffDetailPage'
import OwnerStaffEditPage from './pages/owner/OwnerStaffEditPage'
import OwnerStoreProfilePage from './pages/owner/OwnerStoreProfilePage'
import OwnerStoreEditPage from './pages/owner/OwnerStoreEditPage'
import OwnerLayout from './components/owner/OwnerLayout'
import StaffLayout from './components/staff/StaffLayout'
import StaffLoginPage from './pages/staff/StaffLoginPage'
import StaffDashboardPage from './pages/staff/StaffDashboardPage'
import StaffNotificationsPage from './pages/staff/StaffNotificationsPage'
import StaffOrderListPage from './pages/staff/StaffOrderListPage'
import StaffOrderDetailPage from './pages/staff/StaffOrderDetailPage'
import StaffProcessOrderPage from './pages/staff/StaffProcessOrderPage'
import StaffProductsPage from './pages/staff/StaffProductsPage'
import StaffProductDetailPage from './pages/staff/StaffProductDetailPage'
import StaffProfilePage from './pages/staff/StaffProfilePage'
import CustomerLoginPage from './pages/customer/CustomerLoginPage'
import CustomerRegisterPage from './pages/customer/CustomerRegisterPage'
import CustomerForgotPasswordPage from './pages/customer/CustomerForgotPasswordPage'
import CustomerHomePage from './pages/customer/CustomerHomePage'
import CustomerStorePage from './pages/customer/CustomerStorePage'
import CustomerProductDetailPage from './pages/customer/CustomerProductDetailPage'
import CustomerChatPage from './pages/customer/CustomerChatPage'
import CustomerCartPage from './pages/customer/CustomerCartPage'
import CustomerCheckoutPage from './pages/customer/CustomerCheckoutPage'
import CustomerOrderConfirmationPage from './pages/customer/CustomerOrderConfirmationPage'
import CustomerProfilePage from './pages/customer/CustomerProfilePage'
import CustomerProfileEditPage from './pages/customer/CustomerProfileEditPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CustomerHomePage />} />
      <Route path="/masuk" element={<CustomerLoginPage />} />
      <Route path="/daftar" element={<CustomerRegisterPage />} />
      <Route path="/lupa-password" element={<CustomerForgotPasswordPage />} />
      <Route path="/toko/:slug" element={<CustomerStorePage />} />
      <Route path="/toko/:slug/produk/:id" element={<CustomerProductDetailPage />} />
      <Route path="/pelanggan/chat" element={<CustomerChatPage />} />
      <Route path="/keranjang" element={<CustomerCartPage />} />
      <Route path="/pelanggan/checkout/:shopSlug" element={<CustomerCheckoutPage />} />
      <Route path="/pelanggan/pesanan/:id/konfirmasi" element={<CustomerOrderConfirmationPage />} />
      <Route path="/pelanggan/profil" element={<CustomerProfilePage />} />
      <Route path="/pelanggan/profil/ubah" element={<CustomerProfileEditPage />} />
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/pemilikUMKM-login" element={<OwnerLoginPage />} />
      <Route path="/owner/login" element={<Navigate to="/pemilikUMKM-login" replace />} />
      <Route path="/owner/daftar" element={<OwnerRegisterPage />} />
      <Route element={<StaffLayout />}>
        <Route path="/staff" element={<Navigate to="/staff/dashboard" replace />} />
        <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
        <Route path="/staff/pesanan" element={<StaffOrderListPage />} />
        <Route path="/staff/pesanan/:id" element={<StaffOrderDetailPage />} />
        <Route path="/staff/pesanan/:id/proses" element={<StaffProcessOrderPage />} />
        <Route path="/staff/produk" element={<StaffProductsPage />} />
        <Route path="/staff/produk/:id" element={<StaffProductDetailPage />} />
        <Route path="/staff/notifikasi" element={<StaffNotificationsPage />} />
        <Route path="/staff/profil" element={<StaffProfilePage />} />
      </Route>
      <Route element={<OwnerLayout />}>
        <Route path="/owner" element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
        <Route path="/owner/pesanan" element={<OwnerOrderListPage />} />
        <Route path="/owner/pesan" element={<OwnerChatPage />} />
        <Route path="/owner/pesanan/baru" element={<OwnerPosPage />} />
        <Route path="/owner/pesanan/:id" element={<OwnerOrderDetailPage />} />
        <Route path="/owner/keuangan" element={<OwnerFinancePage />} />
        <Route path="/owner/laporan-keuangan" element={<OwnerReportPage />} />
        <Route path="/owner/laporan" element={<OwnerReportPage />} />
        <Route path="/owner/produk" element={<OwnerProductStockPage />} />
        <Route path="/owner/produk/baru" element={<OwnerProductFormPage />} />
        <Route path="/owner/produk/:id" element={<OwnerProductDetailPage />} />
        <Route path="/owner/produk-stok" element={<OwnerProductStockPage />} />
        <Route path="/owner/pratinjau" element={<OwnerStorefrontPreviewPage />} />
        <Route path="/owner/toko" element={<OwnerStoreProfilePage />} />
        <Route path="/owner/toko/ubah" element={<OwnerStoreEditPage />} />
        <Route path="/owner/kelola-staf" element={<KelolaStafPage />} />
        <Route
          path="/owner/kelola-staf/detail-staf/:id"
          element={<OwnerStaffDetailPage />}
        />
        <Route
          path="/owner/kelola-staf/detail-staf/:id/ubah"
          element={<OwnerStaffEditPage />}
        />
        <Route path="/owner/*" element={<OwnerPlaceholderPage />} />
      </Route>
      <Route path="/admin-login" element={<AdminLoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route element={<AdminLayout />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/umkm" element={<AdminUmkmListPage />} />
        <Route path="/admin/kelola-umkm" element={<AdminUmkmListPage />} />
        <Route path="/admin/umkm/detail/:id" element={<AdminUmkmDetailPage />} />
        <Route path="/admin/umkm/:id" element={<AdminUmkmDetailPage />} />
        <Route path="/admin/kategori" element={<AdminCategoryPage />} />
        <Route
          path="/admin/kategori/tambah-kategori"
          element={<AdminCategoryAddPage />}
        />
        <Route
          path="/admin/kategori/edit-kategori/:id"
          element={<AdminCategoryEditPage />}
        />
        <Route path="/admin/pesanan" element={<AdminMonitoringOrderPage />} />
        <Route path="/admin/pengguna" element={<AdminUserManagementPage />} />
        <Route path="/admin/kelola-pengguna" element={<AdminUserManagementPage />} />
        <Route
          path="/admin/kelola-pengguna/toko-terkait/:slug"
          element={<AdminStoreRelationPage />}
        />
        <Route
          path="/admin/kelola-pengguna/toko-terkait/:slug/audit-log-hubungan"
          element={<AdminStoreAuditLogPage />}
        />
        <Route path="/admin/log" element={<AdminActivityLogPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

