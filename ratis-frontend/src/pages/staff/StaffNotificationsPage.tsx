import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from 'lucide-react'
import { staffApi } from '../../lib/api/services'
import type { StaffNotification } from '../../lib/api/types'
import { getStaffSession } from '../../lib/staff-auth'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const pageSize = 10

function formatRelativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.max(0, Math.floor(diff / 60000))
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari lalu`
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function notificationVisual(type: string) {
  if (type.includes('order')) {
    return {
      icon: ShoppingBag,
      className: 'bg-[#eef4ff] text-[#2563eb]',
    }
  }
  return { icon: Bell, className: 'bg-[#fef3c7] text-[#b45309]' }
}

export default function StaffNotificationsPage() {
  const session = getStaffSession()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<StaffNotification[]>([])
  const [unread, setUnread] = useState(0)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      try {
        const result = await staffApi.notifications({
          unreadOnly: unreadOnly ? 'true' : undefined,
          page,
          limit: pageSize,
        })
        setNotifications(result.data)
        setUnread(result.summary.unread)
        setTotal(result.meta.total)
        setError(null)
      } catch (err: any) {
        setError(err?.userMessage || 'Gagal memuat notifikasi.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [page, unreadOnly],
  )

  useEffect(() => {
    setLoading(true)
    void loadNotifications(true)
  }, [loadNotifications])

  useEffect(() => {
    const handleRefresh = () => void loadNotifications()
    window.addEventListener('ratis:staff-refresh', handleRefresh)
    return () => window.removeEventListener('ratis:staff-refresh', handleRefresh)
  }, [loadNotifications])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  if (!session) {
    return null
  }

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  async function openNotification(notification: StaffNotification) {
    if (busyId) return
    if (!notification.isRead) {
      setBusyId(notification.id)
      try {
        await staffApi.markNotificationRead(notification.id)
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item,
          ),
        )
        setUnread((current) => Math.max(0, current - 1))
        window.dispatchEvent(new Event('ratis:staff-data-changed'))
      } catch {
        showToast('Gagal menandai notifikasi sebagai dibaca.', 'danger')
      } finally {
        setBusyId(null)
      }
    }

    if (notification.orderId) navigate(`/staff/pesanan/${notification.orderId}`)
    else navigate('/staff/pesanan')
  }

  async function markAllRead() {
    if (markingAll || unread === 0) return
    setMarkingAll(true)
    try {
      await staffApi.markAllNotificationsRead()
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnread(0)
      showToast('Semua notifikasi ditandai sudah dibaca.')
      window.dispatchEvent(new Event('ratis:staff-data-changed'))
      if (unreadOnly) await loadNotifications(true)
    } catch (err: any) {
      showToast(err?.userMessage || 'Gagal menandai semua notifikasi.', 'danger')
    } finally {
      setMarkingAll(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)

  return (
    <div className="mx-auto w-full max-w-[980px] px-5 pb-12 pt-6 sm:px-8 lg:pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            Notifikasi
          </h1>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Pesanan baru dan pembaruan operasional toko {session.storeName}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadNotifications()}
            disabled={refreshing}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={unread === 0 || markingAll}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b4a45] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            <CheckCheck className="size-4" />
            {markingAll ? 'Menyimpan...' : 'Tandai Semua Dibaca'}
          </button>
        </div>
      </div>

      <section className="mt-5 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-[#fef3c7] text-[#b45309]">
              <BellRing className="size-4" />
            </span>
            <div>
              <p className="text-[12.5px] font-bold text-ink">
                {unread > 0 ? `${unread} notifikasi belum dibaca` : 'Semua notifikasi sudah dibaca'}
              </p>
              <p className="text-[10.5px] text-slate-500">Total {total} notifikasi</p>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[11.5px] font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(event) => {
                setUnreadOnly(event.target.checked)
                setPage(1)
              }}
              className="size-4 rounded border-line accent-primary"
            />
            Tampilkan hanya yang belum dibaca
          </label>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-[86px] animate-pulse rounded-xl bg-slate-50" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle className="mx-auto size-8 text-amber-500" />
            <p className="mt-2 text-sm font-bold text-ink">Gagal memuat notifikasi</p>
            <p className="mt-1 text-xs text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void loadNotifications()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12px] font-semibold text-white hover:bg-[#093d39]"
            >
              <RefreshCw className="size-4" />
              Coba Lagi
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="mx-auto size-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-ink">Tidak ada notifikasi</p>
            <p className="mt-1 text-xs text-slate-500">
              {unreadOnly
                ? 'Semua notifikasi sudah kamu baca.'
                : 'Notifikasi pesanan baru akan muncul di sini.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {notifications.map((notification) => {
              const visual = notificationVisual(notification.type)
              const Icon = visual.icon
              const busy = busyId === notification.id

              return (
                <button
                  key={notification.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void openNotification(notification)}
                  className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-[#fafbff] ${
                    notification.isRead ? 'bg-white' : 'bg-[#f8fbff]'
                  } disabled:cursor-wait`}
                >
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${visual.className}`}>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[12.5px] font-bold text-ink">
                        {notification.title}
                      </span>
                      {!notification.isRead && (
                        <span className="rounded-full bg-[#dbeafe] px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-[#1d4ed8]">
                          Baru
                        </span>
                      )}
                      <span className="ml-auto text-[9.5px] text-slate-400">
                        {formatRelativeTime(notification.createdAt)}
                      </span>
                    </span>
                    <span className="mt-1 block text-[11.5px] leading-relaxed text-slate-600">
                      {notification.message}
                    </span>
                    <span className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-primary">
                      {notification.orderCode ? `Lihat pesanan ${notification.orderCode}` : 'Buka daftar pesanan'}
                      <ChevronRight className="size-3" />
                    </span>
                  </span>
                  {notification.isRead && (
                    <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                      <Check className="size-3" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-500">
            Halaman <span className="font-bold text-ink">{safePage}</span> dari{' '}
            <span className="font-bold text-ink">{totalPages}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={safePage === 1}
              aria-label="Halaman sebelumnya"
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={safePage === totalPages}
              aria-label="Halaman berikutnya"
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      <div className="mt-4 flex gap-2.5 rounded-xl border border-line bg-white p-3.5 text-[10.5px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 size-4 shrink-0 text-slate-400" />
        Notifikasi baru dibuat saat pelanggan menyelesaikan checkout. Klik notifikasi untuk membuka
        detail pesanan terkait.
      </div>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] font-medium shadow-lg lg:bottom-6 lg:right-6 ${
            toast.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : toast.tone === 'danger'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-sky-200 bg-sky-50 text-sky-800'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          ) : toast.tone === 'danger' ? (
            <XCircle className="size-4 shrink-0 text-red-500" />
          ) : (
            <Info className="size-4 shrink-0 text-sky-600" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  )
}
