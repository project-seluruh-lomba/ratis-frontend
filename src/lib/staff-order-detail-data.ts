import {
  staffOrderListOrders,
  type StaffOrderListOrder,
  type StaffOrderServiceType,
} from './staff-order-list-data'

export type StaffOrderDetailItemVisual = 'coffee' | 'croissant' | 'tea' | 'donut'

export type StaffOrderDetailItem = {
  id: string
  name: string
  sku: string
  qty: number
  unitPrice: number
  note?: string
  instruction?: string
  visual: StaffOrderDetailItemVisual
}

type StaffOrderDetailExtra = {
  items: StaffOrderDetailItem[]
  subtotal: number
  tax: number
  paymentRef: string
}

export type StaffOrderDetail = Omit<StaffOrderListOrder, 'items'> &
  StaffOrderDetailExtra & {
    initials: string
    itemCount: number
    serviceLabel: string
    orderMethod: string
  }

export const staffOrderBusinessDateLabel = 'Senin, 23 Nov 2026'

const detailExtras: Record<string, StaffOrderDetailExtra> = {
  'staff-ord-001': {
    items: [
      {
        id: 'item-kopi-susu-aren',
        name: 'Kopi Susu Gula Aren 250ml',
        sku: 'KOP-AREN-250',
        qty: 2,
        unitPrice: 22000,
        note: 'Racikan: Less sugar 50% • Bawa Tumbler',
        visual: 'coffee',
      },
      {
        id: 'item-butter-croissant',
        name: 'Butter Croissant Artisanal',
        sku: 'PST-CRS-001',
        qty: 1,
        unitPrice: 28000,
        instruction: 'Instruksi: Hangatkan di microwave',
        visual: 'croissant',
      },
      {
        id: 'item-earl-grey-tea',
        name: 'Earl Grey Milk Tea w/ Grass Jelly',
        sku: 'TEA-EGM-002',
        qty: 1,
        unitPrice: 24000,
        note: 'Normal sugar & ice',
        visual: 'tea',
      },
    ],
    subtotal: 96000,
    tax: 9600,
    paymentRef: 'QR-839210',
  },
  'staff-ord-002': {
    items: [
      {
        id: 'item-espresso-blend',
        name: 'Espresso Roast Blend',
        sku: 'ESP-BLD-001',
        qty: 1,
        unitPrice: 22000,
        note: 'Double shot',
        visual: 'coffee',
      },
      {
        id: 'item-croissant-almond',
        name: 'Croissant Almond Mentega',
        sku: 'PST-CRA-002',
        qty: 2,
        unitPrice: 15000,
        instruction: 'Instruksi: Hangatkan sebelum disajikan',
        visual: 'croissant',
      },
    ],
    subtotal: 52000,
    tax: 0,
    paymentRef: 'CASH-1408',
  },
  'staff-ord-003': {
    items: [
      {
        id: 'item-matcha-latte-jumbo',
        name: 'Matcha Latte Jumbo',
        sku: 'TEA-MAT-003',
        qty: 1,
        unitPrice: 32000,
        note: 'Ganti Oat Milk',
        visual: 'tea',
      },
    ],
    subtotal: 32000,
    tax: 0,
    paymentRef: 'QR-839188',
  },
  'staff-ord-004': {
    items: [
      {
        id: 'item-caramel-macchiato',
        name: 'Caramel Macchiato Hot',
        sku: 'CAR-MAC-004',
        qty: 2,
        unitPrice: 30000,
        note: 'Extra hot',
        visual: 'coffee',
      },
      {
        id: 'item-cinnamon-roll',
        name: 'Cinnamon Roll Warm',
        sku: 'PST-CIN-005',
        qty: 1,
        unitPrice: 18000,
        instruction: 'Instruksi: Hangatkan 45 detik',
        visual: 'croissant',
      },
    ],
    subtotal: 78000,
    tax: 0,
    paymentRef: 'EDC-5521',
  },
  'staff-ord-005': {
    items: [
      {
        id: 'item-americano-iced',
        name: 'Americano Iced',
        sku: 'AMR-ICE-006',
        qty: 1,
        unitPrice: 22000,
        note: 'Less ice',
        visual: 'coffee',
      },
      {
        id: 'item-donat-gula-halus',
        name: 'Donat Gula Halus',
        sku: 'DNT-GLA-007',
        qty: 1,
        unitPrice: 13000,
        visual: 'donut',
      },
    ],
    subtotal: 35000,
    tax: 0,
    paymentRef: 'QR-839044',
  },
  'staff-ord-006': {
    items: [
      {
        id: 'item-kopi-tubruk',
        name: 'Kopi Tubruk Robusta Gayo',
        sku: 'KOP-TBR-008',
        qty: 2,
        unitPrice: 14000,
        note: 'Tanpa gula',
        visual: 'coffee',
      },
    ],
    subtotal: 28000,
    tax: 0,
    paymentRef: 'CASH-1397',
  },
  'staff-ord-007': {
    items: [
      {
        id: 'item-cappuccino-gula-aren',
        name: 'Cappuccino Gula Aren',
        sku: 'CAP-ARN-009',
        qty: 1,
        unitPrice: 28000,
        note: 'Tanpa gula tambahan, es sedikit',
        visual: 'coffee',
      },
      {
        id: 'item-butter-croissant-007',
        name: 'Butter Croissant',
        sku: 'PST-BTR-010',
        qty: 1,
        unitPrice: 14000,
        visual: 'croissant',
      },
    ],
    subtotal: 42000,
    tax: 0,
    paymentRef: 'QR-839120',
  },
  'staff-ord-008': {
    items: [
      {
        id: 'item-kopi-susu-008',
        name: 'Kopi Susu Gula Aren 250ml',
        sku: 'KOP-AREN-250',
        qty: 1,
        unitPrice: 22000,
        visual: 'coffee',
      },
    ],
    subtotal: 22000,
    tax: 0,
    paymentRef: 'QR-838990',
  },
  'staff-ord-009': {
    items: [
      {
        id: 'item-matcha-009',
        name: 'Matcha Latte Jumbo',
        sku: 'TEA-MAT-003',
        qty: 1,
        unitPrice: 32000,
        note: 'Ganti Oat Milk',
        visual: 'tea',
      },
      {
        id: 'item-croissant-009',
        name: 'Croissant Almond Mentega',
        sku: 'PST-CRA-002',
        qty: 1,
        unitPrice: 14000,
        visual: 'croissant',
      },
    ],
    subtotal: 46000,
    tax: 0,
    paymentRef: 'QR-838944',
  },
  'staff-ord-010': {
    items: [
      {
        id: 'item-americano-010',
        name: 'Americano Iced',
        sku: 'AMR-ICE-006',
        qty: 2,
        unitPrice: 20000,
        visual: 'coffee',
      },
    ],
    subtotal: 40000,
    tax: 0,
    paymentRef: 'CASH-1391',
  },
  'staff-ord-011': {
    items: [
      {
        id: 'item-caramel-011',
        name: 'Caramel Macchiato Hot',
        sku: 'CAR-MAC-004',
        qty: 1,
        unitPrice: 30000,
        visual: 'coffee',
      },
      {
        id: 'item-donat-011',
        name: 'Donat Gula Halus',
        sku: 'DNT-GLA-007',
        qty: 1,
        unitPrice: 16000,
        visual: 'donut',
      },
    ],
    subtotal: 46000,
    tax: 0,
    paymentRef: 'EDC-5518',
  },
  'staff-ord-012': {
    items: [
      {
        id: 'item-espresso-012',
        name: 'Espresso Roast Blend',
        sku: 'ESP-BLD-001',
        qty: 1,
        unitPrice: 22000,
        visual: 'coffee',
      },
    ],
    subtotal: 22000,
    tax: 0,
    paymentRef: 'QR-838870',
  },
  'staff-ord-013': {
    items: [
      {
        id: 'item-kopi-susu-013',
        name: 'Kopi Susu Gula Aren 250ml',
        sku: 'KOP-AREN-250',
        qty: 2,
        unitPrice: 22000,
        note: 'Racikan: normal sugar & ice',
        visual: 'coffee',
      },
    ],
    subtotal: 44000,
    tax: 0,
    paymentRef: 'QR-838842',
  },
  'staff-ord-014': {
    items: [
      {
        id: 'item-cinnamon-014',
        name: 'Cinnamon Roll Warm',
        sku: 'PST-CIN-005',
        qty: 1,
        unitPrice: 18000,
        visual: 'croissant',
      },
      {
        id: 'item-kopi-tubruk-014',
        name: 'Kopi Tubruk Robusta Gayo',
        sku: 'KOP-TBR-008',
        qty: 1,
        unitPrice: 18000,
        visual: 'coffee',
      },
    ],
    subtotal: 36000,
    tax: 0,
    paymentRef: 'CASH-1386',
  },
  'staff-ord-015': {
    items: [
      {
        id: 'item-butter-croissant-015',
        name: 'Butter Croissant',
        sku: 'PST-BTR-010',
        qty: 1,
        unitPrice: 14000,
        visual: 'croissant',
      },
      {
        id: 'item-earl-grey-015',
        name: 'Earl Grey Tea',
        sku: 'TEA-EGR-011',
        qty: 1,
        unitPrice: 26000,
        visual: 'tea',
      },
    ],
    subtotal: 40000,
    tax: 0,
    paymentRef: 'QR-838810',
  },
  'staff-ord-016': {
    items: [
      {
        id: 'item-matcha-016',
        name: 'Matcha Latte Jumbo',
        sku: 'TEA-MAT-003',
        qty: 1,
        unitPrice: 32000,
        visual: 'tea',
      },
    ],
    subtotal: 32000,
    tax: 0,
    paymentRef: 'QR-838770',
  },
  'staff-ord-017': {
    items: [
      {
        id: 'item-americano-017',
        name: 'Americano Iced',
        sku: 'AMR-ICE-006',
        qty: 1,
        unitPrice: 22000,
        visual: 'coffee',
      },
      {
        id: 'item-croissant-017',
        name: 'Croissant Almond Mentega',
        sku: 'PST-CRA-002',
        qty: 1,
        unitPrice: 15000,
        visual: 'croissant',
      },
    ],
    subtotal: 37000,
    tax: 0,
    paymentRef: 'CASH-1381',
  },
  'staff-ord-018': {
    items: [
      {
        id: 'item-kopi-tubruk-018',
        name: 'Kopi Tubruk Robusta Gayo',
        sku: 'KOP-TBR-008',
        qty: 2,
        unitPrice: 14000,
        visual: 'coffee',
      },
    ],
    subtotal: 28000,
    tax: 0,
    paymentRef: 'QR-838722',
  },
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getServiceLabel(serviceType: StaffOrderServiceType, spot: string) {
  if (serviceType === 'Dine-in') return `Dine-in / Disajikan ke ${spot}`
  if (serviceType === 'Takeaway') {
    return `Takeaway / Pick-up Counter ${spot.replace(/^Pick-up\s+/, '')}`
  }
  return `Pick-up / ${spot}`
}

function getOrderMethod(serviceType: StaffOrderServiceType, spot: string) {
  if (serviceType === 'Dine-in') return `QR Dine-in (${spot})`
  if (serviceType === 'Takeaway') return `QR Takeaway (${spot})`
  return `QR Pick-up (${spot})`
}

export function getStaffOrderDetail(id: string | undefined): StaffOrderDetail | undefined {
  if (!id) return undefined

  const baseOrder = staffOrderListOrders.find((order) => order.id === id)
  const extra = detailExtras[id]

  if (!baseOrder || !extra) return undefined

  return {
    ...baseOrder,
    ...extra,
    initials: getInitials(baseOrder.customer),
    itemCount: extra.items.length,
    serviceLabel: getServiceLabel(baseOrder.serviceType, baseOrder.spot),
    orderMethod: getOrderMethod(baseOrder.serviceType, baseOrder.spot),
  }
}
