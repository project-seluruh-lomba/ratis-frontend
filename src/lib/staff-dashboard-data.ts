export type StaffOrderStatus = 'pending' | 'diproses'

export type StaffDashboardOrder = {
  id: string
  code: string
  receivedAt: string
  minutesAgo: number
  isNew: boolean
  status: StaffOrderStatus
  customer: string
  initials: string
  fulfillment: string
  itemCount: number
  itemSummary: string
  note: string
  payment?: string
  baristaNote?: string
}

export const staffOrdersNeedingAction: StaffDashboardOrder[] = [
  {
    id: 'staff-ord-001',
    code: 'RTS-20261123-001',
    receivedAt: '14.20 WIB',
    minutesAgo: 8,
    isNew: true,
    status: 'pending',
    customer: 'Rina Wijaya',
    initials: 'RW',
    fulfillment: 'Takeaway • Meja Bar #02',
    itemCount: 2,
    itemSummary: 'Kopi Susu Aren x2',
    note: 'Less sugar 50%, normal ice',
    payment: 'QRIS Statis Kasir (Lunas)',
  },
  {
    id: 'staff-ord-002',
    code: 'RTS-20261123-002',
    receivedAt: '14.15 WIB',
    minutesAgo: 13,
    isNew: true,
    status: 'pending',
    customer: 'Dimas Pratama',
    initials: 'DP',
    fulfillment: 'Dine-in • Meja 05 (Lantai 1)',
    itemCount: 3,
    itemSummary: 'Espresso Blend x1, Croissant Almond x2',
    note: 'Hangatkan croissant, sajikan terpisah',
    payment: 'Tunai Kasir (Pas)',
  },
  {
    id: 'staff-ord-003',
    code: 'RTS-20261123-003',
    receivedAt: '13.50 WIB',
    minutesAgo: 38,
    isNew: false,
    status: 'diproses',
    customer: 'Siti Nurhaliza',
    initials: 'SN',
    fulfillment: 'Takeaway • Pick-up Counter',
    itemCount: 1,
    itemSummary: 'Matcha Latte Jumbo x1',
    note: 'Oat milk substitution, extra shot',
    baristaNote: 'Sedang diracik di bar',
  },
]

export const staffDashboardStats = {
  pending: 3,
  newInFifteenMinutes: 2,
  incomingToday: 18,
  shiftEstimate: 24,
  completedToday: 15,
  onTimeRate: '94%',
  averageMinutes: 6,
  lowStockCount: 2,
  averageCompletion: '5,8',
  paceDelta: '+12%',
}

export type StaffLowStockLevel = 'kritis' | 'hampir'

export type StaffLowStockItem = {
  id: string
  name: string
  category: string
  remaining: number
  minimum: number
  unit: string
  level: StaffLowStockLevel
  visual: 'coffee' | 'croissant'
}

export const staffLowStockItems: StaffLowStockItem[] = [
  {
    id: 'kopi-susu-gula-aren-250',
    name: 'Kopi Susu Gula Aren 250ml',
    category: 'Minuman Ready-to-Drink',
    remaining: 3,
    minimum: 10,
    unit: 'botol',
    level: 'kritis',
    visual: 'coffee',
  },
  {
    id: 'croissant-almond-mentega',
    name: 'Croissant Almond Mentega',
    category: 'Makanan Ringan / Pastry',
    remaining: 1,
    minimum: 5,
    unit: 'pcs',
    level: 'hampir',
    visual: 'croissant',
  },
]

export const staffShiftInfo = {
  label: 'Shift Pagi (08:00 – 16:00 WIB)',
  staffId: 'STF-042',
  checklist: [
    'Sesi login kasir berlaku 8 jam demi keamanan integritas pesanan pelanggan.',
    'Pembatalan pesanan wajib menyertakan alasan valid (minimal 10 hingga 300 karakter).',
    'Hubungi Pemilik Toko via saluran darurat jika terdapat kendala pada sistem fisik atau kelistrikan bar.',
  ],
}

export const staffNotifications = [
  {
    id: 'staff-notif-001',
    title: 'Pesanan baru masuk',
    message: 'RTS-20261123-001 • Rina Wijaya',
    time: '8 menit lalu',
  },
  {
    id: 'staff-notif-002',
    title: 'Pesanan baru menunggu diproses',
    message: 'RTS-20261123-002 • Dimas Pratama',
    time: '13 menit lalu',
  },
]

export const staffLowStockBadgeMeta: Record<
  StaffLowStockLevel,
  { label: string; badgeClassName: string; barClassName: string }
> = {
  kritis: {
    label: 'Stok Kritis',
    badgeClassName: 'bg-[#fef3c7] text-[#b45309]',
    barClassName: 'bg-[#f59e0b]',
  },
  hampir: {
    label: 'Hampir Habis',
    badgeClassName: 'bg-[#fee2e2] text-[#b91c1c]',
    barClassName: 'bg-[#ef4444]',
  },
}
