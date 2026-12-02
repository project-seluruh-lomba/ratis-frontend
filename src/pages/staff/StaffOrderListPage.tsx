import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  CreditCard,
  Eye,
  Filter,
  Hourglass,
  Info,
  QrCode,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  UtensilsCrossed,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import StaffCancelOrderModal from '../../components/staff/StaffCancelOrderModal'
import { staffApi } from '../../lib/api/services'
import type { OrderStatus, StaffOrder, StaffStatusCounts } from '../../lib/api/types'
import { getStaffSession } from '../../lib/staff-auth'

type StatusFilter = 'semua' | OrderStatus
type DateRange = 'today' | '7' | '30'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const pageSize = 10
const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp ${numberFormatter.format(value)}`
}

function formatTimeWib(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  })
    .format(new Date(value))
    .replace(':', '.')
}

function formatDateWib(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function minutesSince(value: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
}

function wibDateString(daysBack = 0) {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000)
  wib.setUTCDate(wib.getUTCDate() - daysBack)
  return wib.toISOString().slice(0, 10)
}

function paymentIcon(method: string): LucideIcon {
  const normalized = method.toLowerCase()
  if (normalized.includes('qris')) return QrCode
  if (normalized.includes('tunai') || normalized.includes('kas')) return Banknote
  return CreditCard
}

function serviceIcon(fulfillment: string) {
  const normalized = fulfillment.toLowerCase()
  if (normalized.includes('dine')) return UtensilsCrossed
  if (normalized.includes('kirim')) return ShoppingBag
  return Store
}

function serviceLabel(order: StaffOrder) {
  const normalized = order.fulfillment.toLowerCase()
  if (normalized.includes('dine')) return 'Dine-in'
  if (normalized.includes('kirim')) return 'Dikirim'
  return 'Pick-up'
}

const statusMeta: Record<
  OrderStatus,
  { label: string; badgeClassName: string; icon: LucideIcon }
> = {
  pending: {
    label: 'Menunggu Kasir',
    badgeClassName: 'bg-[#fef3c7] text-[#b45309]',
    icon: Clock3,
  },
  diproses: {
    label: 'Sedang Diproses',
    badgeClassName: 'bg-[#dbeafe] text-[#1d4ed8]',
    icon: RefreshCw,
  },
  selesai: {
    label: 'Selesai',
    badgeClassName: 'bg-[#dcfce7] text-[#15803d]',
    icon: Check,
  },
  dibatalkan: {
    label: 'Dibatalkan',
    badgeClassName: 'bg-[#fee2e2] text-[#b91c1c]',
    icon: XCircle,
  },
}

const statusTabs: {
  key: StatusFilter
  label: string
  icon: LucideIcon
  countClassName: string
}[] = [
  {
    key: 'semua',
    label: 'Semua Pesanan',
    icon: ReceiptText,
    countClassName: 'bg-[#e0e7ff] text-[#4f46e5]',
  },
  {
    key: 'pending',
    label: 'Menunggu / Pending',
    icon: Clock3,
    countClassName: 'bg-[#fef3c7] text-[#b45309]',
  },
  {
    key: 'diproses',
    label: 'Sedang Diproses',
    icon: RefreshCw,
    countClassName: 'bg-[#dbeafe] text-[#1d4ed8]',
  },
  {
    key: 'selesai',
    label: 'Selesai',
    icon: CheckCircle2,
    countClassName: 'bg-[#dcfce7] text-[#15803d]',
  },
  {
    key: 'dibatalkan',
    label: 'Dibatalkan',
    icon: XCircle,
    countClassName: 'bg-[#fee2e2] text-[#b91c1c]',
  },
]

function isStatusFilter(value: string | null): value is StatusFilter {
  return (
    value === 'semua' ||
    value === 'pending' ||
    value === 'diproses' ||
    value === 'selesai' ||
    value === 'dibatalkan'
  )
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = statusMeta[status]
  const Icon = meta.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10.5px] font-bold ${meta.badgeClassName}`}
    >
      <Icon className="size-3" />
      {meta.label}
    </span>
  )
}

function PaymentPill({ order }: { order: StaffOrder }) {
  if (order.status === 'dibatalkan') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5f9] px-2.5 py-1 text-[10px] font-semibold text-slate-600">
        <RotateCcw className="size-3" />
        Stok Dikembalikan
      </span>
    )
  }

  const Icon = paymentIcon(order.paymentMethod)

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[10px] font-semibold text-[#15803d]">
      <Icon className="size-3" />
      {order.paymentMethod || 'Pembayaran'} - {order.paymentStatus}
    </span>
  )
}

function SkeletonRows() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="h-[116px] animate-pulse rounded-xl border border-line bg-slate-50" />
      ))}
    </div>
  )
}

export default function StaffOrderListPage() {
  const session = getStaffSession()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const initialStatus = searchParams.get('status')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(
    isStatusFilter(initialStatus) ? initialStatus : 'semua',
  )
  const [dateRange, setDateRange] = useState<DateRange>(
    searchParams.get('range') === 'today' ? 'today' : 'today',
  )
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [orders, setOrders] = useState<StaffOrder[]>([])
  const [counts, setCounts] = useState<StaffStatusCounts>({
    semua: 0,
    pending: 0,
    diproses: 0,
    selesai: 0,
    dibatalkan: 0,
  })
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [cancelTarget, setCancelTarget] = useState<StaffOrder | null>(null)
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null)

  const readOnly = session?.storeStatus !== 'aktif'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadOrders = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      try {
        const days = dateRange === 'today' ? 0 : Number(dateRange) - 1
        const result = await staffApi.orders({
          status: statusFilter === 'semua' ? undefined : statusFilter,
          q: query || undefined,
          from: wibDateString(days),
          to: wibDateString(0),
          page,
          limit: pageSize,
        })
        setOrders(result.data)
        setCounts(result.summary.statusCounts)
        setTotal(result.meta.total)
        setError(null)
      } catch (err: any) {
        setError(err?.userMessage || 'Gagal memuat daftar pesanan.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [dateRange, page, query, statusFilter],
  )

  useEffect(() => {
    setLoading(true)
    void loadOrders(true)
  }, [loadOrders])

  useEffect(() => {
    const handleRefresh = () => void loadOrders()
    window.addEventListener('ratis:staff-refresh', handleRefresh)
    window.addEventListener('ratis:staff-data-changed', handleRefresh)
    return () => {
      window.removeEventListener('ratis:staff-refresh', handleRefresh)
      window.removeEventListener('ratis:staff-data-changed', handleRefresh)
    }
  }, [loadOrders])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!cancelTarget) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCancelTarget(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cancelTarget])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, total)
  const hasActiveFilters =
    statusFilter !== 'semua' || dateRange !== 'today' || search.trim().length > 0

  const visiblePages = useMemo(() => {
    const pages: number[] = []
    const first = Math.max(1, safePage - 2)
    const last = Math.min(totalPages, first + 4)
    for (let current = first; current <= last; current += 1) pages.push(current)
    return pages
  }, [safePage, totalPages])

  if (!session) {
    return null
  }

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  function changeStatusFilter(next: StatusFilter) {
    setStatusFilter(next)
    setPage(1)
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'semua') nextParams.delete('status')
    else nextParams.set('status', next)
    setSearchParams(nextParams, { replace: true })
  }

  function resetFilters() {
    setStatusFilter('semua')
    setDateRange('today')
    setSearch('')
    setQuery('')
    setPage(1)
    setSearchParams({}, { replace: true })
  }

  async function completeOrder(order: StaffOrder) {
    if (readOnly || busyOrderId) return
    setBusyOrderId(order.id)
    try {
      const updated = await staffApi.updateOrderStatus(order.id, { status: 'selesai' })
      setOrders((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      )
      showToast(`Pesanan ${order.code} selesai diproses. Pemasukan otomatis dibuat.`)
      window.dispatchEvent(new Event('ratis:staff-data-changed'))
      await loadOrders(true)
    } catch (err: any) {
      showToast(err?.userMessage || 'Gagal menyelesaikan pesanan. Muat ulang data.', 'danger')
      await loadOrders(true)
    } finally {
      setBusyOrderId(null)
    }
  }

  async function confirmCancel(reason: string) {
    if (!cancelTarget || readOnly) return
    const target = cancelTarget
    try {
      const updated = await staffApi.updateOrderStatus(target.id, {
        status: 'dibatalkan',
        reason,
      })
      setOrders((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      )
      showToast(`Pesanan ${target.code} dibatalkan. Stok sudah dikembalikan.`, 'danger')
      setCancelTarget(null)
      window.dispatchEvent(new Event('ratis:staff-data-changed'))
      await loadOrders(true)
    } catch (err: any) {
      showToast(err?.userMessage || 'Gagal membatalkan pesanan. Muat ulang data.', 'danger')
      setCancelTarget(null)
      await loadOrders(true)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-12 pt-6 sm:px-8 lg:pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            Pesanan
          </h1>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Kelola antrean pesanan toko {session.storeName} hari ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={refreshing}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
          <Link
            to="/staff/dashboard"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
          >
            <ClipboardList className="size-4" />
            Dashboard
          </Link>
        </div>
      </div>

      <section className="mt-5 rounded-2xl border border-[#dfe5f5] bg-[#eef1fb] p-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
            <Hourglass className="size-[18px]" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13.5px] font-bold leading-snug text-ink">
                {counts.pending > 0
                  ? `${counts.pending} Pesanan Memerlukan Tindakan Cepat`
                  : 'Semua Pesanan Sudah Tertangani'}
              </p>
              {counts.pending > 0 && (
                <span className="rounded-md bg-[#fee2e2] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#b91c1c]">
                  Prioritas Tinggi
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {counts.diproses} sedang diproses - {counts.selesai} selesai -{' '}
              {counts.dibatalkan} dibatalkan
            </p>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-slate-500 xl:flex">
            <RefreshCw className="size-3.5" />
            Data mengikuti filter status dan tanggal
          </p>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {statusTabs.map(({ key, label, icon: Icon, countClassName }) => {
          const active = statusFilter === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => changeStatusFilter(key)}
              className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                active
                  ? 'border-primary bg-primary-soft/30 shadow-sm'
                  : 'border-line bg-white hover:border-primary/30'
              }`}
            >
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${countClassName}`}>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10.5px] font-semibold text-slate-500">
                  {label}
                </span>
                <span className="mt-0.5 block text-[16px] font-extrabold leading-none text-ink">
                  {counts[key] ?? 0}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <section className="mt-5 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari kode pesanan atau nama pelanggan..."
              className="h-10 w-full rounded-xl border border-line bg-[#f8fafc] pl-10 pr-3 text-[12px] text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
              <Filter className="ml-1.5 size-3.5 text-slate-400" />
              {(
                [
                  { key: 'today' as DateRange, label: 'Hari ini' },
                  { key: '7' as DateRange, label: '7 hari' },
                  { key: '30' as DateRange, label: '30 hari' },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    setDateRange(option.key)
                    setPage(1)
                  }}
                  className={`h-8 rounded-lg px-2.5 text-[10.5px] font-semibold transition ${
                    dateRange === option.key
                      ? 'bg-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-slate-600 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className="size-3.5" />
              Reset
            </button>
          </div>
        </div>

        {readOnly && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-[11.5px] text-amber-900">
            <AlertTriangle className="size-4 shrink-0" />
            Toko sedang tidak aktif. Aksi proses, selesai, dan batalkan dinonaktifkan.
          </div>
        )}

        {loading ? (
          <SkeletonRows />
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle className="mx-auto size-8 text-amber-500" />
            <p className="mt-2 text-sm font-bold text-ink">Gagal memuat pesanan</p>
            <p className="mt-1 text-xs text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12px] font-semibold text-white hover:bg-[#093d39]"
            >
              <RefreshCw className="size-4" />
              Coba Lagi
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center">
            <ReceiptText className="mx-auto size-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-ink">Tidak ada pesanan</p>
            <p className="mt-1 text-xs text-slate-500">
              Belum ada pesanan yang cocok dengan filter saat ini.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[12px] font-semibold text-slate-700 hover:border-primary/30 hover:text-primary"
            >
              <RotateCcw className="size-4" />
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {orders.map((order) => {
              const ServiceIcon = serviceIcon(order.fulfillment)
              const busy = busyOrderId === order.id

              return (
                <article
                  key={order.id}
                  className="p-4 transition hover:bg-[#fafbff]"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                    <Link
                      to={`/staff/pesanan/${order.id}`}
                      className="text-[13px] font-extrabold tracking-tight text-ink hover:text-primary"
                    >
                      {order.code}
                    </Link>
                    {order.isNew && (
                      <span className="rounded bg-[#ccfbf1] px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wide text-primary">
                        Baru
                      </span>
                    )}
                    <span aria-hidden className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500">
                      <Clock3 className="size-3" />
                      {formatDateWib(order.createdAt)} {formatTimeWib(order.createdAt)} WIB
                      {order.status === 'pending' && ` (${minutesSince(order.createdAt)} mnt lalu)`}
                    </span>
                    <span className="ml-auto">
                      <OrderStatusBadge status={order.status} />
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[200px_minmax(0,1fr)_auto] lg:items-center">
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-bold text-ink">
                        {order.customerName}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                        <ServiceIcon className="size-3" />
                        {serviceLabel(order)}
                        {order.address ? ` - ${order.address}` : ''}
                      </p>
                    </div>

                    <div className="min-w-0 rounded-lg border border-line bg-[#f8fafc] px-3 py-2">
                      <p className="truncate text-[11px] font-semibold text-ink">
                        {order.itemCount} item -{' '}
                        {order.items.map((item) => `${item.name} x${item.qty}`).join(', ')}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        Catatan: {order.note || 'Tidak ada catatan'} - Total{' '}
                        {formatRupiah(order.total)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      {order.status === 'pending' && (
                        <Link
                          to={`/staff/pesanan/${order.id}/proses`}
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-[#0b4a45] px-3 text-[11px] font-bold text-white transition hover:bg-[#093d39]"
                        >
                          <CheckCircle2 className="size-3.5" />
                          Proses
                        </Link>
                      )}
                      {order.status === 'diproses' && (
                        <button
                          type="button"
                          disabled={readOnly || busy}
                          onClick={() => void completeOrder(order)}
                          className="flex h-9 items-center gap-1.5 rounded-lg bg-[#0b4a45] px-3 text-[11px] font-bold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                        >
                          <Check className="size-3.5" />
                          {busy ? 'Menyimpan...' : 'Selesaikan'}
                        </button>
                      )}
                      {(order.status === 'pending' || order.status === 'diproses') && (
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => setCancelTarget(order)}
                          className="flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-[11px] font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <XCircle className="size-3.5" />
                          Batalkan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(`/staff/pesanan/${order.id}`)}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[11px] font-bold text-slate-700 transition hover:border-primary/30 hover:text-primary"
                      >
                        <Eye className="size-3.5" />
                        Detail
                      </button>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <PaymentPill order={order} />
                    {order.cancelReason && (
                      <span className="text-[10.5px] text-red-600">
                        Alasan: {order.cancelReason}
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-500">
            Menampilkan{' '}
            <span className="font-bold text-ink">
              {start}-{end}
            </span>{' '}
            dari <span className="font-bold text-ink">{total}</span> pesanan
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

            {visiblePages.map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => setPage(pageNumber)}
                aria-current={safePage === pageNumber ? 'page' : undefined}
                className={`flex size-9 items-center justify-center rounded-lg text-[12px] font-bold transition ${
                  safePage === pageNumber
                    ? 'bg-primary text-white'
                    : 'border border-line bg-white text-slate-600 hover:border-primary/30 hover:text-primary'
                }`}
              >
                {pageNumber}
              </button>
            ))}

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

      {cancelTarget && (
        <StaffCancelOrderModal
          order={{
            code: cancelTarget.code,
            customer: cancelTarget.customerName,
            serviceType: serviceLabel(cancelTarget),
            spot: cancelTarget.address || cancelTarget.fulfillment,
            paymentMethod: cancelTarget.paymentMethod,
            total: cancelTarget.total,
            items: cancelTarget.items.map((item) => ({ qty: item.qty, name: item.name })),
          }}
          staffName={session.name}
          staffCode={session.staffRole}
          onClose={() => setCancelTarget(null)}
          onConfirm={(reason) => void confirmCancel(reason)}
        />
      )}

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
