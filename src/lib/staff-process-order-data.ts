export type StaffProcessOrderItem = {
  id: string
  name: string
  qty: number
  unitLabel: string
  category: string
  station: string
  options: string[]
  unitPrice: number
  lineTotal: number
  stockNote: string
  packaging: string
  visual: 'coffee' | 'croissant' | 'tea'
}

export type StaffProcessOrder = {
  id: string
  code: string
  ticketId: string
  shift: string
  status: 'pending' | 'diproses'
  customer: string
  phone: string
  fulfillmentLabel: string
  pickupMethod: string
  paymentLabel: string
  paymentMethod: string
  receivedAt: string
  minutesAgo: number
  targetTime: string
  targetMinutes: number
  note: string
  items: StaffProcessOrderItem[]
  subtotal: number
  taxNote: string
  total: number
  completenessPercent: number
}

export const staffProcessOrders: StaffProcessOrder[] = [
  {
    id: 'staff-ord-001',
    code: 'RTS-20261123-001',
    ticketId: '#TRX-9941',
    shift: 'Shift Pagi',
    status: 'pending',
    customer: 'Rina Wijaya',
    phone: '+62 812-9844-3120',
    fulfillmentLabel: 'Takeaway • Meja Bar #02',
    pickupMethod: 'Ambil di Counter Bar',
    paymentLabel: 'Lunas (QRIS Dinamis)',
    paymentMethod: 'QRIS Dinamis',
    receivedAt: '14.22 WIB',
    minutesAgo: 3,
    targetTime: '14:32 WIB',
    targetMinutes: 10,
    note: '"Less sugar 50%, normal ice. Jangan pakai sedotan plastik ya kak, bawa tumbler sendiri."',
    items: [
      {
        id: 'item-kopi-susu-aren',
        name: 'Kopi Susu Gula Aren',
        qty: 2,
        unitLabel: 'porsi',
        category: 'Bar/Minuman / Espresso Bar',
        station: 'Espresso Bar',
        options: ['Less Ice', 'Normal Sugar (50%)', 'Shot Double Espresso'],
        unitPrice: 24000,
        lineTotal: 48000,
        stockNote: 'Fresh Milk Dairy 3L, Sirup Aren House Blend Aman',
        packaging: 'Tumbler Pelanggan Diterima',
        visual: 'coffee',
      },
      {
        id: 'item-butter-croissant',
        name: 'Butter Croissant',
        qty: 1,
        unitLabel: 'pcs',
        category: 'Bakery / Oven Warmer',
        station: 'Bakery Display',
        options: ['Dihangatkan 45 Detik', 'Kemasan Foodgrade Paper'],
        unitPrice: 29600,
        lineTotal: 29600,
        stockNote: 'Etalase Pastry (Sisa 8 pcs)',
        packaging: 'Set Timer Oven Otomatis',
        visual: 'croissant',
      },
      {
        id: 'item-earl-grey-tea',
        name: 'Earl Grey Tea (Dingin)',
        qty: 1,
        unitLabel: 'cup',
        category: 'Bar Minuman / Cold Brew Station',
        station: 'Cold Brew Station',
        options: ['Sugar Free', 'Fresh Lemon Slice', 'Cold Water Steep'],
        unitPrice: 28000,
        lineTotal: 28000,
        stockNote: 'Tea Bag Batch #04 & Lemon Segar OK',
        packaging: 'Bahan Siap Disajikan',
        visual: 'tea',
      },
    ],
    subtotal: 105600,
    taxNote: 'Termasuk',
    total: 105600,
    completenessPercent: 100,
  },
  {
    id: 'staff-ord-002',
    code: 'RTS-20261123-002',
    ticketId: '#TRX-9938',
    shift: 'Shift Pagi',
    status: 'pending',
    customer: 'Dimas Pratama',
    phone: '+62 857-2210-8891',
    fulfillmentLabel: 'Dine-in • Meja 05 (Lantai 1)',
    pickupMethod: 'Disajikan ke Meja 05',
    paymentLabel: 'Lunas (Tunai Kasir)',
    paymentMethod: 'Tunai Kasir',
    receivedAt: '14.15 WIB',
    minutesAgo: 13,
    targetTime: '14:25 WIB',
    targetMinutes: 10,
    note: '"Hangatkan croissant, sajikan terpisah dari minuman."',
    items: [
      {
        id: 'item-espresso-blend',
        name: 'Espresso Blend',
        qty: 1,
        unitLabel: 'cup',
        category: 'Bar/Minuman / Espresso Bar',
        station: 'Espresso Bar',
        options: ['Double Shot', 'Less Sugar'],
        unitPrice: 22000,
        lineTotal: 22000,
        stockNote: 'Biji Espresso House Blend Aman',
        packaging: 'Bahan Siap Disajikan',
        visual: 'coffee',
      },
      {
        id: 'item-croissant-almond',
        name: 'Croissant Almond',
        qty: 2,
        unitLabel: 'pcs',
        category: 'Bakery / Oven Warmer',
        station: 'Bakery Display',
        options: ['Dihangatkan 45 Detik', 'Kemasan Foodgrade Paper'],
        unitPrice: 15000,
        lineTotal: 30000,
        stockNote: 'Etalase Pastry (Sisa 6 pcs)',
        packaging: 'Set Timer Oven Otomatis',
        visual: 'croissant',
      },
    ],
    subtotal: 52000,
    taxNote: 'Termasuk',
    total: 52000,
    completenessPercent: 100,
  },
  {
    id: 'staff-ord-003',
    code: 'RTS-20261123-003',
    ticketId: '#TRX-9931',
    shift: 'Shift Pagi',
    status: 'diproses',
    customer: 'Siti Nurhaliza',
    phone: '+62 813-5577-2044',
    fulfillmentLabel: 'Takeaway • Pick-up Counter',
    pickupMethod: 'Ambil di Pick-up Counter',
    paymentLabel: 'Lunas (QRIS Dinamis)',
    paymentMethod: 'QRIS Dinamis',
    receivedAt: '13.50 WIB',
    minutesAgo: 38,
    targetTime: '14:00 WIB',
    targetMinutes: 10,
    note: '"Oat milk substitution, extra shot."',
    items: [
      {
        id: 'item-matcha-latte-jumbo',
        name: 'Matcha Latte Jumbo',
        qty: 1,
        unitLabel: 'cup',
        category: 'Bar Minuman / Cold Brew Station',
        station: 'Cold Brew Station',
        options: ['Oat Milk Substitution', 'Extra Shot'],
        unitPrice: 32000,
        lineTotal: 32000,
        stockNote: 'Matcha Powder & Oat Milk Aman',
        packaging: 'Tumbler Pelanggan Diterima',
        visual: 'tea',
      },
    ],
    subtotal: 32000,
    taxNote: 'Termasuk',
    total: 32000,
    completenessPercent: 100,
  },
  {
    id: 'staff-ord-007',
    code: 'RTS-20261123-007',
    ticketId: '#TRX-9918',
    shift: 'Shift Pagi',
    status: 'pending',
    customer: 'Nadia Putri',
    phone: '+62 811-2200-7788',
    fulfillmentLabel: 'Takeaway • Pick-up Counter',
    pickupMethod: 'Ambil di Pick-up Counter',
    paymentLabel: 'Lunas (QRIS Dinamis)',
    paymentMethod: 'QRIS Dinamis',
    receivedAt: '12.05 WIB',
    minutesAgo: 143,
    targetTime: '12:15 WIB',
    targetMinutes: 10,
    note: '"Tanpa gula tambahan, es sedikit."',
    items: [
      {
        id: 'item-cappuccino-gula-aren',
        name: 'Cappuccino Gula Aren',
        qty: 1,
        unitLabel: 'cup',
        category: 'Bar/Minuman / Espresso Bar',
        station: 'Espresso Bar',
        options: ['Less Sugar', 'Es Sedikit'],
        unitPrice: 28000,
        lineTotal: 28000,
        stockNote: 'Fresh Milk Dairy 3L & Biji Espresso House Blend Aman',
        packaging: 'Tumbler Pelanggan Diterima',
        visual: 'coffee',
      },
      {
        id: 'item-butter-croissant-007',
        name: 'Butter Croissant',
        qty: 1,
        unitLabel: 'pcs',
        category: 'Bakery / Oven Warmer',
        station: 'Bakery Display',
        options: ['Dihangatkan 45 Detik', 'Kemasan Foodgrade Paper'],
        unitPrice: 14000,
        lineTotal: 14000,
        stockNote: 'Etalase Pastry (Sisa 8 pcs)',
        packaging: 'Set Timer Oven Otomatis',
        visual: 'croissant',
      },
    ],
    subtotal: 42000,
    taxNote: 'Termasuk',
    total: 42000,
    completenessPercent: 100,
  },
]

export function getStaffProcessOrder(id: string | undefined) {
  return staffProcessOrders.find((order) => order.id === id)
}
