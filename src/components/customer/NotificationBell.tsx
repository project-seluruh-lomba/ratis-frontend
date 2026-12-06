import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import CustomerNotificationDrawer from './CustomerNotificationDrawer'
import {
  CUSTOMER_NOTIFICATIONS_CHANGE_EVENT,
  CUSTOMER_NOTIFICATIONS_OPEN_EVENT,
  getCustomerUnreadNotificationCount,
} from '../../lib/customer-notifications'

type NotificationBellProps = {
  className?: string
}

export default function NotificationBell({ className = '' }: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(() => getCustomerUnreadNotificationCount())

  useEffect(() => {
    const sync = () => setUnreadCount(getCustomerUnreadNotificationCount())
    const handleOpen = () => setOpen(true)
    sync()
    window.addEventListener(CUSTOMER_NOTIFICATIONS_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    window.addEventListener(CUSTOMER_NOTIFICATIONS_OPEN_EVENT, handleOpen)
    return () => {
      window.removeEventListener(CUSTOMER_NOTIFICATIONS_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
      window.removeEventListener(CUSTOMER_NOTIFICATIONS_OPEN_EVENT, handleOpen)
    }
  }, [])

  const label = unreadCount > 0 ? `Buka notifikasi, ${unreadCount} belum dibaca` : 'Buka notifikasi'

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {open && <CustomerNotificationDrawer onClose={() => setOpen(false)} />}
    </>
  )
}
