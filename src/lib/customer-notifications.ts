export type CustomerNotificationStatus = 'pending' | 'diproses' | 'selesai' | 'dibatalkan' | 'info'

export type CustomerNotification = {
  id: string
  title: string
  message: string
  orderCode: string | null
  shopName: string | null
  shopPhotoUrl: string | null
  status: CustomerNotificationStatus
  isRead: boolean
  createdAt: string
}

export const CUSTOMER_NOTIFICATIONS_STORAGE_KEY = 'ratis.customer.notifications.v1'
export const CUSTOMER_NOTIFICATIONS_CHANGE_EVENT = 'ratis-customer-notifications-change'
export const CUSTOMER_NOTIFICATIONS_OPEN_EVENT = 'ratis-customer-notifications-open'

const WIB_TIME_ZONE = 'Asia/Jakarta'
const STATUSES: CustomerNotificationStatus[] = ['pending', 'diproses', 'selesai', 'dibatalkan', 'info']

function dateKey(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function orderCode(date: Date, sequence: string): string {
  return `RTS-${dateKey(date).replace(/-/g, '')}-${sequence}`
}

function buildSeedNotifications(): CustomerNotification[] {
  const now = Date.now()
  const entries: Array<{
    offsetMs: number
    title: string
    message: string
    shopName: string
    status: CustomerNotificationStatus
    isRead: boolean
    sequence: string
  }> = [
    {
      offsetMs: 45 * 60_000,
      title: 'Pesanan sedang diproses',
      message: 'Kopi Nusantara mulai menyiapkan pesanan Anda untuk pengantaran.',
      shopName: 'Kopi Nusantara',
      status: 'diproses',
      isRead: false,
      sequence: '0042',
    },
    {
      offsetMs: 2 * 60 * 60_000,
      title: 'Pesanan berhasil dibuat',
      message: 'Menunggu konfirmasi dari Roti Hangat. Bayar langsung saat ambil di toko.',
      shopName: 'Roti Hangat',
      status: 'pending',
      isRead: false,
      sequence: '0041',
    },
    {
      offsetMs: 5 * 60 * 60_000,
      title: 'Pesanan selesai',
      message: 'Pesanan Anda di Jamu Sehat telah diselesaikan. Terima kasih telah berbelanja.',
      shopName: 'Jamu Sehat',
      status: 'selesai',
      isRead: false,
      sequence: '0039',
    },
    {
      offsetMs: 27 * 60 * 60_000,
      title: 'Pesanan selesai',
      message: 'Pesanan kain batik dari Batik Lestari telah diterima dengan baik.',
      shopName: 'Batik Lestari',
      status: 'selesai',
      isRead: true,
      sequence: '0028',
    },
    {
      offsetMs: 3 * 24 * 60 * 60_000,
      title: 'Pesanan dibatalkan',
      message: 'Pesanan di Dapur Sari dibatalkan atas permintaan Anda.',
      shopName: 'Dapur Sari',
      status: 'dibatalkan',
      isRead: true,
      sequence: '0019',
    },
  ]

  return entries.map((entry, index) => {
    const createdAt = new Date(now - entry.offsetMs)
    return {
      id: `seed-notification-${index + 1}`,
      title: entry.title,
      message: entry.message,
      orderCode: orderCode(createdAt, entry.sequence),
      shopName: entry.shopName,
      shopPhotoUrl: null,
      status: entry.status,
      isRead: entry.isRead,
      createdAt: createdAt.toISOString(),
    }
  })
}

function normalizeNotification(value: unknown): CustomerNotification | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.id !== 'string' || typeof record.title !== 'string' || typeof record.message !== 'string') return null

  const status = STATUSES.includes(record.status as CustomerNotificationStatus)
    ? (record.status as CustomerNotificationStatus)
    : 'info'

  return {
    id: record.id,
    title: record.title,
    message: record.message,
    orderCode: typeof record.orderCode === 'string' ? record.orderCode : null,
    shopName: typeof record.shopName === 'string' ? record.shopName : null,
    shopPhotoUrl: typeof record.shopPhotoUrl === 'string' ? record.shopPhotoUrl : null,
    status,
    isRead: Boolean(record.isRead),
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : new Date().toISOString(),
  }
}

function writeNotifications(notifications: CustomerNotification[], notify: boolean): void {
  try {
    localStorage.setItem(CUSTOMER_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications))
  } catch {
    return
  }
  if (notify) window.dispatchEvent(new Event(CUSTOMER_NOTIFICATIONS_CHANGE_EVENT))
}

export function getCustomerNotifications(): CustomerNotification[] {
  try {
    const raw = localStorage.getItem(CUSTOMER_NOTIFICATIONS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed
          .map(normalizeNotification)
          .filter((item): item is CustomerNotification => item !== null)
      }
    }
  } catch {
    // ignore and fall back to seed data
  }

  const seed = buildSeedNotifications()
  writeNotifications(seed, false)
  return seed
}

export function getCustomerUnreadNotificationCount(): number {
  return getCustomerNotifications().filter((notification) => !notification.isRead).length
}

export function markCustomerNotificationRead(id: string): void {
  const notifications = getCustomerNotifications()
  if (!notifications.some((notification) => notification.id === id && !notification.isRead)) return
  writeNotifications(
    notifications.map((notification) => (notification.id === id ? { ...notification, isRead: true } : notification)),
    true,
  )
}

export function markAllCustomerNotificationsRead(): void {
  const notifications = getCustomerNotifications()
  if (!notifications.some((notification) => !notification.isRead)) return
  writeNotifications(
    notifications.map((notification) => ({ ...notification, isRead: true })),
    true,
  )
}

export function openCustomerNotifications(): void {
  window.dispatchEvent(new Event(CUSTOMER_NOTIFICATIONS_OPEN_EVENT))
}

export function isNotificationFromToday(iso: string): boolean {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return false
  return dateKey(date) === dateKey(new Date())
}

export function formatNotificationTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso

  const time = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(':', '.')

  const key = dateKey(date)
  const todayKey = dateKey(new Date())
  const yesterdayKey = dateKey(new Date(Date.now() - 24 * 60 * 60_000))

  if (key === todayKey) return `${time} WIB`
  if (key === yesterdayKey) return `Kemarin · ${time} WIB`

  const day = new Intl.DateTimeFormat('id-ID', {
    timeZone: WIB_TIME_ZONE,
    day: '2-digit',
    month: 'short',
  }).format(date)

  return `${day} · ${time} WIB`
}
