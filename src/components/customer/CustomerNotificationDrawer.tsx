import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  Settings,
  X,
  XCircle,
} from 'lucide-react'
import {
  CUSTOMER_NOTIFICATIONS_CHANGE_EVENT,
  formatNotificationTime,
  getCustomerNotifications,
  isNotificationFromToday,
  markAllCustomerNotificationsRead,
  markCustomerNotificationRead,
  type CustomerNotification,
  type CustomerNotificationStatus,
} from '../../lib/customer-notifications'

const PLACEHOLDER_SHOP = '/placeholder-shop.svg'

const STATUS_META: Record<CustomerNotificationStatus, { icon: typeof Bell; tone: string }> = {
  pending: { icon: Clock, tone: 'bg-amber-100 text-amber-800' },
  diproses: { icon: Settings, tone: 'bg-blue-100 text-blue-800' },
  selesai: { icon: CheckCircle2, tone: 'bg-green-100 text-green-800' },
  dibatalkan: { icon: XCircle, tone: 'bg-red-100 text-red-800' },
  info: { icon: Info, tone: 'bg-primary-soft text-primary' },
}

type Filter = 'all' | 'unread'

type CustomerNotificationDrawerProps = {
  onClose: () => void
}

export default function CustomerNotificationDrawer({ onClose }: CustomerNotificationDrawerProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [notifications, setNotifications] = useState<CustomerNotification[]>(() => getCustomerNotifications())
  const [closing, setClosing] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const closeTimerRef = useRef<number | null>(null)

  const handleClose = useCallback(() => {
    if (closing) return
    setClosing(true)
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    closeTimerRef.current = window.setTimeout(() => onClose(), prefersReducedMotion ? 0 : 220)
  }, [closing, onClose])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const sync = () => setNotifications(getCustomerNotifications())
    window.addEventListener(CUSTOMER_NOTIFICATIONS_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CUSTOMER_NOTIFICATIONS_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [handleClose])

  const unreadCount = notifications.filter((notification) => !notification.isRead).length
  const visibleNotifications = filter === 'unread' ? notifications.filter((notification) => !notification.isRead) : notifications
  const todayNotifications = visibleNotifications.filter((notification) => isNotificationFromToday(notification.createdAt))
  const earlierNotifications = visibleNotifications.filter((notification) => !isNotificationFromToday(notification.createdAt))

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-sm motion-reduce:animate-none ${closing ? 'animate-fade-out' : 'animate-fade-in'}`}
      role="presentation"
      onClick={handleClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-notification-title"
        onClick={(event) => event.stopPropagation()}
        className={`relative flex h-full w-full max-w-[420px] flex-col overflow-hidden rounded-l-2xl border border-line bg-white shadow-2xl motion-reduce:animate-none ${closing ? 'animate-drawer-out' : 'animate-drawer-in'}`}
      >
        <header className="relative shrink-0 overflow-hidden border-b border-line bg-white px-6 pb-4 pt-6">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <svg className="absolute inset-0 size-full text-line opacity-50">
              <defs>
                <pattern id="customer-notif-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.25" fill="currentColor" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#customer-notif-dot-grid)" />
            </svg>
            <span className="absolute -right-10 -top-12 size-36 rounded-full bg-primary-soft/65" />
            <span className="absolute -bottom-10 left-8 size-24 rounded-full bg-primary-soft/40" />
          </div>

          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Bell className="size-5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span role="status" aria-label={`${unreadCount} notifikasi belum dibaca`} className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold tabular-nums text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </span>
                <div className="flex flex-col">
                  <h2 id="customer-notification-title" className="text-lg font-semibold text-ink">Notifikasi</h2>
                  <span className="text-xs text-slate-600">Pembaruan pesanan Anda</span>
                </div>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleClose}
                aria-label="Tutup panel notifikasi"
                className="inline-flex size-[44px] items-center justify-center rounded-xl border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="Filter notifikasi" className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  aria-pressed={filter === 'all'}
                  className={`inline-flex min-h-[36px] items-center justify-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${filter === 'all' ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink hover:bg-primary-soft hover:text-primary'}`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unread')}
                  aria-pressed={filter === 'unread'}
                  className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${filter === 'unread' ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink hover:bg-primary-soft hover:text-primary'}`}
                >
                  Belum dibaca <span className="tabular-nums">({unreadCount})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => markAllCustomerNotificationsRead()}
                disabled={unreadCount === 0}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60"
              >
                <CheckCheck className="size-4" aria-hidden="true" /> Tandai dibaca
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {visibleNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                {filter === 'unread' ? <BellOff className="size-6" aria-hidden="true" /> : <Bell className="size-6" aria-hidden="true" />}
              </span>
              <div className="flex max-w-xs flex-col gap-1">
                <h3 className="text-base font-semibold text-ink">{filter === 'unread' ? 'Tidak ada notifikasi baru' : 'Belum ada notifikasi'}</h3>
                <p className="text-pretty text-xs text-muted">
                  {filter === 'unread' ? 'Semua pembaruan pesanan Anda sudah dibaca.' : 'Pembaruan pesanan Anda akan muncul di sini.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {todayNotifications.length > 0 && (
                <NotificationGroup title="Hari ini" notifications={todayNotifications} />
              )}
              {earlierNotifications.length > 0 && (
                <NotificationGroup title="Sebelumnya" notifications={earlierNotifications} />
              )}
            </>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-slate-50 px-6 py-3">
          <span className="text-xs text-slate-600">Notifikasi dalam aplikasi</span>
          <Link
            to="/pelanggan/pesanan"
            onClick={handleClose}
            className="inline-flex items-center gap-1 rounded text-xs font-semibold text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Lihat pesanan saya <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </footer>
      </aside>
    </div>
  )
}

function NotificationGroup({ title, notifications }: { title: string; notifications: CustomerNotification[] }) {
  return (
    <div>
      <div className="border-b border-line bg-slate-50 px-6 py-2">
        <span className="text-xs font-semibold text-slate-600">{title}</span>
      </div>
      <div className="divide-y divide-line">
        {notifications.map((notification) => (
          <NotificationItem key={notification.id} notification={notification} />
        ))}
      </div>
    </div>
  )
}

function NotificationItem({ notification }: { notification: CustomerNotification }) {
  const meta = STATUS_META[notification.status]
  const StatusIcon = meta.icon
  const unread = !notification.isRead

  return (
    <button
      type="button"
      onClick={() => markCustomerNotificationRead(notification.id)}
      aria-label={`${notification.title}${unread ? ' (belum dibaca)' : ''}`}
      className={`flex w-full items-start gap-3 px-6 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${unread ? 'bg-primary-soft/35 hover:bg-primary-soft/60' : 'bg-white hover:bg-slate-50'}`}
    >
      <div className="relative shrink-0">
        <img
          src={notification.shopPhotoUrl || PLACEHOLDER_SHOP}
          alt={notification.shopName ?? 'Foto toko'}
          onError={(event) => {
            const img = event.currentTarget
            if (img.src.endsWith(PLACEHOLDER_SHOP)) return
            img.src = PLACEHOLDER_SHOP
          }}
          className="size-11 rounded-lg border border-line bg-slate-100 object-cover"
        />
        <span className={`absolute -bottom-1 -right-1 inline-flex size-5 items-center justify-center rounded-full border border-white ${meta.tone}`}>
          <StatusIcon className="size-3" aria-hidden="true" />
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-semibold text-ink">{notification.title}</span>
          {unread && <span role="status" aria-label="Belum dibaca" className="mt-1 inline-block size-2.5 shrink-0 rounded-full bg-primary" />}
        </div>
        <p className={`text-pretty text-xs ${unread ? 'text-slate-600' : 'text-muted'}`}>{notification.message}</p>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {notification.orderCode ? (
            <span className="text-xs font-semibold tabular-nums text-primary">{notification.orderCode}</span>
          ) : (
            <span />
          )}
          <span className="shrink-0 text-xs tabular-nums text-muted">{formatNotificationTime(notification.createdAt)}</span>
        </div>
      </div>
    </button>
  )
}
