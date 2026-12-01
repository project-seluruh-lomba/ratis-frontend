import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  CreditCard,
  Eye,
  Filter,
  Hourglass,
  Info,
  MoreVertical,
  QrCode,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  TriangleAlert,
  UtensilsCrossed,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { getStaffSession } from '../../lib/staff-auth'
import { staffShiftInfo } from '../../lib/staff-dashboard-data'
import StaffCancelOrderModal from '../../components/staff/StaffCancelOrderModal'
import {
  staffOrderListBusinessDate,
  staffOrderListOrders,
  type StaffOrderListOrder,
  type StaffOrderListStatus,
  type StaffOrderServiceType,
} from '../../lib/staff-order-list-data'

type StatusFilter = 'semua' | StaffOrderListStatus

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const pageSize = 6

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp ${numberFormatter.format(value)}`
}

const statusMeta: Record<
  StaffOrderListStatus,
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
    label: 'Selesai Hari Ini',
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

const serviceIcons: Record<StaffOrderServiceType, LucideIcon> = {
  'Dine-in': UtensilsCrossed,
  Takeaway: ShoppingBag,
  'Pick-up': Store,
}

function getTimeNote(order: StaffOrderListOrder) {
  if (order.status === 'dibatalkan') {
    return { text: '(Batal)', className: 'text-red-500' }
  }

  if (order.status === 'selesai') {
    return { text: '(Selesai)', className: 'text-emerald-600' }
  }

  return { text: `${order.minutesAgo ?? 0} mnt lalu`, className: 'text-[#c2842b]' }
}

function OrderStatusBadge({ status }: { status: StaffOrderListStatus }) {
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

function PaymentPill({ order }: { order: StaffOrderListOrder }) {
  if (order.status === 'dibatalkan') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f5f9] px-2.5 py-1 text-[10px] font-semibold text-slate-600">
        <RotateCcw className="size-3" />
        Pengembalian Tunai
      </span>
    )
  }

  const Icon =
    order.paymentMethod === 'QRIS Kasir'
      ? QrCode
      : order.paymentMethod === 'Tunai Kasir'
        ? Banknote
        : CreditCard

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[10px] font-semibold text-[#15803d]">
      <Icon className="size-3" />
      {order.paymentMethod} • Lunas
    </span>
  )
}

function ServiceLine({ order }: { order: StaffOrderListOrder }) {
  const Icon = serviceIcons[order.serviceType]

  return (
    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
      <Icon className="size-3" />
      {order.serviceType}
      <span className="text-slate-300">•</span>
      {order.spot}
    </p>
  )
}

function PrimaryAction({
  order,
  onComplete,
  onOpenDetail,
  fullWidth = false,
}: {
  order: StaffOrderListOrder
  onComplete: (order: StaffOrderListOrder) => void
  onOpenDetail: (order: StaffOrderListOrder) => void
  fullWidth?: boolean
}) {
  const base = `inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-[12px] font-semibold transition ${
    fullWidth ? 'w-full' : ''
  }`

  if (order.status === 'pending') {
    return (
      <Link
        to={`/staff/pesanan/${order.id}/proses`}
        onClick={(event) => event.stopPropagation()}
        className={`${base} bg-[#0b4a45] text-white hover:bg-[#093d39]`}
      >
        <CheckCircle2 className="size-4" />
        Proses Pesanan
      </Link>
    )
  }

  if (order.status === 'diproses') {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onComplete(order)
        }}
        className={`${base} bg-[#0b4a45] text-white hover:bg-[#093d39]`}
      >
        <Check className="size-4" />
        Selesaikan Pesanan
      </button>
    )
  }

  if (order.status === 'selesai') {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onOpenDetail(order)
        }}
        className={`${base} border border-line bg-[#f4f7fb] text-slate-700 hover:border-primary/30 hover:text-primary`}
      >
        <Eye className="size-4" />
        Detail
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onOpenDetail(order)
      }}
      className={`${base} border border-line bg-[#f4f7fb] text-slate-700 hover:border-primary/30 hover:text-primary`}
    >
      <Clock3 className="size-4" />
      Lihat Alasan
    </button>
  )
}

function Pagination({
  page,
  totalPages,
  start,
  end,
  total,
  onPageChange,
}: {
  page: number
  totalPages: number
  start: number
  end: number
  total: number
  onPageChange: (page: number) => void
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[11px] text-slate-500">
        Menampilkan{' '}
        <span className="font-bold text-ink">
          {start}–{end}
        </span>{' '}
        dari <span className="font-bold text-ink">{total}</span> pesanan hari ini
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="Halaman sebelumnya"
          className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-slate-500"
        >
          <ChevronLeft className="size-4" />
        </button>

        {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            aria-current={page === pageNumber ? 'page' : undefined}
            className={`flex size-9 items-center justify-center rounded-lg text-[12px] font-bold transition ${
              page === pageNumber
                ? 'bg-primary text-white'
                : 'border border-line bg-white text-slate-600 hover:border-primary/30 hover:text-primary'
            }`}
          >
            {pageNumber}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="Halaman berikutnya"
          className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-slate-500"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}

export default function StaffOrderListPage() {
  const session = getStaffSession()
  const navigate = useNavigate()

  const [orders, setOrders] = useState<StaffOrderListOrder[]>(() =>
    staffOrderListOrders.map((order) => ({ ...order })),
  )
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('semua')
  const [serviceFilter, setServiceFilter] = useState<'semua' | StaffOrderServiceType>('semua')
  const [dateRange, setDateRange] = useState<0 | 7 | 30>(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [menuOrderId, setMenuOrderId] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] = useState<StaffOrderListOrder | null>(null)

  const statusCounts = useMemo(() => {
    return {
      semua: orders.length,
      pending: orders.filter((order) => order.status === 'pending').length,
      diproses: orders.filter((order) => order.status === 'diproses').length,
      selesai: orders.filter((order) => order.status === 'selesai').length,
      dibatalkan: orders.filter((order) => order.status === 'dibatalkan').length,
    }
  }, [orders])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()

    return orders.filter((order) => {
      if (statusFilter !== 'semua' && order.status !== statusFilter) return false
      if (serviceFilter !== 'semua' && order.serviceType !== serviceFilter) return false
      if (order.dayOffset > dateRange) return false

      if (!query) return true

      return (
        order.code.toLowerCase().includes(query) || order.customer.toLowerCase().includes(query)
      )
    })
  }, [orders, statusFilter, serviceFilter, dateRange, search])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const pageOrders = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize)
  const start = filteredOrders.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, filteredOrders.length)
  const pendingCount = statusCounts.pending
  const hasActiveFilters =
    statusFilter !== 'semua' ||
    serviceFilter !== 'semua' ||
    dateRange !== 0 ||
    search.trim().length > 0

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    setToast({ message, tone })
  }, [])

  const runRefresh = useCallback(
    (message: string) => {
      if (refreshing) return
      setRefreshing(true)
      window.setTimeout(() => {
        setRefreshing(false)
        showToast(message, 'success')
      }, 700)
    },
    [refreshing, showToast],
  )

  const handleExternalRefresh = useCallback(() => {
    runRefresh('Daftar pesanan berhasil diperbarui.')
  }, [runRefresh])

  useEffect(() => {
    window.addEventListener('ratis:staff-refresh', handleExternalRefresh)
    return () => window.removeEventListener('ratis:staff-refresh', handleExternalRefresh)
  }, [handleExternalRefresh])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  useEffect(() => {
    if (!cancelTarget) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCancelTarget(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cancelTarget])

  if (!session) {
    return null
  }

  function openOrderDetail(order: StaffOrderListOrder) {
    navigate(`/staff/pesanan/${order.id}`)
  }

  function resetFilters() {
    setStatusFilter('semua')
    setServiceFilter('semua')
    setDateRange(0)
    setSearch('')
    setPage(1)
  }

  function changeStatusFilter(next: StatusFilter) {
    setStatusFilter(next)
    setPage(1)
  }

  function handleCompleteOrder(order: StaffOrderListOrder) {
    setOrders((current) =>
      current.map((item) =>
        item.id === order.id ? { ...item, status: 'selesai', isNew: false } : item,
      ),
    )
    showToast(`Pesanan ${order.code} selesai diproses. Pemasukan otomatis dibuat.`)
  }

  function openCancelDialog(order: StaffOrderListOrder) {
    setCancelTarget(order)
  }

  function handleConfirmCancel(reason: string) {
    if (!cancelTarget) return

    setOrders((current) =>
      current.map((item) =>
        item.id === cancelTarget.id
          ? { ...item, status: 'dibatalkan', isNew: false, cancelReason: reason, note: undefined }
          : item,
      ),
    )
    showToast(
      `Pesanan ${cancelTarget.code} dibatalkan. Stok sudah dikembalikan.`,
      'danger',
    )
    setCancelTarget(null)
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-12 pt-6 sm:px-8 lg:pt-7">
      <section className="rounded-2xl border border-[#dfe5f5] bg-[#eef1fb] p-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
            <Hourglass className="size-[18px]" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13.5px] font-bold leading-snug text-ink">
                {pendingCount > 0
                  ? `${pendingCount} Pesanan Memerlukan Tindakan Cepat`
                  : 'Semua Pesanan Sudah Tertangani'}
              </p>
              {pendingCount > 0 && (
                <span className="rounded-md bg-[#fee2e2] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#b91c1c]">
                  Prioritas Tinggi
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Waktu rata-rata persiapan saat ini: <span className="font-bold text-ink">7.4 Menit</span>{' '}
              <span className="text-slate-400">•</span> Mode Antrean POS Aktif
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="hidden items-center gap-1.5 text-[11px] text-slate-500 xl:flex">
              <RefreshCw className="size-3.5" />
              Pembaruan data otomatis setiap 30 detik
            </p>
            <button
              type="button"
              onClick={() => runRefresh('Data pesanan berhasil disinkronkan.')}
              disabled={refreshing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#dfe5f5] bg-white px-3.5 text-[11.5px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-70"
            >
              <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Sinkron
            </button>
          </div>
        </div>
      </section>

      <header className="mt-5 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
              Kelola Pesanan Masuk
            </h1>
            <span className="rounded-full bg-[#fef3c7] px-2.5 py-1 text-[10.5px] font-bold text-[#b45309]">
              {pendingCount} Menunggu
            </span>
          </div>
          <p className="mt-1.5 max-w-[580px] text-[12.5px] leading-relaxed text-slate-500">
            Pantau antrean, proses tiket pesanan baru, dan selesaikan transaksi meja secara
            langsung tanpa hambatan.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => runRefresh('Daftar pesanan berhasil diperbarui.')}
            disabled={refreshing}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[12.5px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-70"
          >
            <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
            Segarkan Daftar
          </button>
          <button
            type="button"
            onClick={() =>
              showToast('Mode Antrean Kasir (POS) belum tersedia untuk portal staf.', 'info')
            }
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12.5px] font-semibold text-white transition hover:bg-[#093d39]"
          >
            <ClipboardList className="size-4" />
            Antrean Kasir (POS Mode)
          </button>
        </div>
      </header>

      <div className="mt-5 flex gap-1.5 overflow-x-auto rounded-2xl bg-[#eef1fb] p-1.5">
        {statusTabs.map(({ key, label, icon: Icon, countClassName }) => {
          const isActive = statusFilter === key

          return (
            <button
              key={key}
              type="button"
              onClick={() => changeStatusFilter(key)}
              aria-pressed={isActive}
              className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[12px] font-semibold transition ${
                isActive
                  ? 'bg-white text-ink shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                  : 'text-slate-600 hover:bg-white/60 hover:text-ink'
              }`}
            >
              <Icon className={`size-4 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
              {label}
              <span
                className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold ${countClassName}`}
              >
                {statusCounts[key]}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Cari nomor/kode pesanan, nama pelanggan"
              aria-label="Cari pesanan"
              className="h-12 w-full rounded-xl border border-transparent bg-[#f4f7fb] pl-11 pr-4 text-[12.5px] text-ink outline-none transition placeholder:text-slate-400 focus:border-primary/30 focus:bg-white focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div className="relative lg:w-[230px]">
            <select
              value={serviceFilter}
              onChange={(event) => {
                setServiceFilter(event.target.value as 'semua' | StaffOrderServiceType)
                setPage(1)
              }}
              aria-label="Filter tipe pesanan"
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-[#f4f7fb] pl-4 pr-10 text-[12.5px] font-medium text-ink outline-none transition focus:border-primary/30 focus:bg-white focus:ring-2 focus:ring-primary/10"
            >
              <option value="semua">Semua Tipe (Dine-in, Takeaway)</option>
              <option value="Dine-in">Dine-in</option>
              <option value="Takeaway">Takeaway</option>
              <option value="Pick-up">Pick-up</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative lg:w-[220px]">
            <select
              value={dateRange}
              onChange={(event) => {
                setDateRange(Number(event.target.value) as 0 | 7 | 30)
                setPage(1)
              }}
              aria-label="Filter tanggal pesanan"
              className="h-12 w-full appearance-none rounded-xl border border-transparent bg-[#f4f7fb] pl-4 pr-10 text-[12.5px] font-medium text-ink outline-none transition focus:border-primary/30 focus:bg-white focus:ring-2 focus:ring-primary/10"
            >
              <option value={0}>Hari Ini ({staffOrderListBusinessDate})</option>
              <option value={7}>7 Hari Terakhir</option>
              <option value={30}>30 Hari Terakhir</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasActiveFilters}
            title="Reset filter"
            aria-label="Reset filter"
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl border transition ${
              hasActiveFilters
                ? 'border-primary/30 bg-primary-soft/50 text-primary hover:bg-primary-soft'
                : 'cursor-not-allowed border-line bg-white text-slate-300'
            }`}
          >
            <Filter className="size-[18px]" />
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <section className="mt-4 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft/60 text-primary">
            <TriangleAlert className="size-6" />
          </span>
          <h2 className="mt-4 text-[18px] font-extrabold tracking-tight text-ink">
            Belum ada pesanan
          </h2>
          <p className="mt-2 max-w-[420px] text-[12.5px] leading-relaxed text-slate-500">
            Pesanan akan muncul di sini setelah pelanggan menyelesaikan checkout. Coba ubah kata
            kunci atau filter yang dipilih.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[12px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
            >
              <Filter className="size-4" />
              Reset filter
            </button>
          )}
        </section>
      ) : (
        <>
          <section className="mt-4 hidden rounded-2xl border border-line bg-white xl:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#eef1fb] text-left">
                  <th className="rounded-tl-2xl px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Kode &amp; Waktu
                  </th>
                  <th className="px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Pelanggan &amp; Meja
                  </th>
                  <th className="px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Rincian Item
                  </th>
                  <th className="px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Total &amp; Pembayaran
                  </th>
                  <th className="px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Status
                  </th>
                  <th className="rounded-tr-2xl px-5 py-3.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-600">
                    Aksi Cepat
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageOrders.map((order) => {
                  const timeNote = getTimeNote(order)
                  const isActionable =
                    order.status === 'pending' || order.status === 'diproses'
                  const isMenuOpen = menuOrderId === order.id

                  return (
                    <tr
                      key={order.id}
                      onClick={() => openOrderDetail(order)}
                      className={`cursor-pointer border-t border-line/70 align-top transition ${
                        order.status === 'dibatalkan'
                          ? 'bg-[#fff6f6] hover:bg-[#ffecec]'
                          : 'bg-white hover:bg-[#fbfcfd]'
                      }`}
                    >
                      <td className="px-5 py-6">
                        <div className="flex flex-wrap items-start gap-1.5">
                          <p className="max-w-[92px] break-words text-[12.5px] font-extrabold leading-snug tracking-tight text-ink">
                            {order.code}
                          </p>
                          {order.isNew && (
                            <span className="rounded bg-primary px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-white">
                              Baru
                            </span>
                          )}
                        </div>
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Clock3 className="size-3.5" />
                          {order.receivedAt}
                        </p>
                        <p className={`mt-0.5 pl-[20px] text-[10px] font-medium ${timeNote.className}`}>
                          {timeNote.text}
                        </p>
                      </td>

                      <td className="px-5 py-6">
                        <p className="text-[12.5px] font-bold leading-snug text-ink">
                          {order.customer}
                        </p>
                        <ServiceLine order={order} />
                        <p className="mt-1.5 text-[10.5px] leading-snug text-slate-500">
                          {order.phone}
                        </p>
                      </td>

                      <td className="px-5 py-6">
                        <div className="space-y-1">
                          {order.items.map((line) => (
                            <p
                              key={line.name}
                              className="text-[11.5px] leading-snug text-slate-700"
                            >
                              <span className="font-bold text-ink">{line.qty}x</span> {line.name}
                            </p>
                          ))}
                        </div>
                        {order.note && (
                          <p className="mt-2 text-[10px] leading-snug text-slate-500">
                            <span className="font-semibold">Catatan:</span> {order.note}
                          </p>
                        )}
                        {order.cancelReason && (
                          <p className="mt-2 text-[10px] font-medium leading-snug text-red-500">
                            <span className="font-bold">Alasan:</span> {order.cancelReason}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-6">
                        <p className="text-[14px] font-extrabold leading-none tracking-tight text-ink">
                          {formatRupiah(order.total)}
                        </p>
                        <div className="mt-1.5">
                          <PaymentPill order={order} />
                        </div>
                      </td>

                      <td className="px-5 py-6">
                        <OrderStatusBadge status={order.status} />
                      </td>

                      <td className="px-5 py-6">
                        <div className="flex items-center gap-1.5">
                          <PrimaryAction
                            order={order}
                            onComplete={handleCompleteOrder}
                            onOpenDetail={openOrderDetail}
                          />

                          <div className="relative">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                setMenuOrderId(isMenuOpen ? null : order.id)
                              }}
                              aria-label={`Aksi lain untuk ${order.code}`}
                              aria-expanded={isMenuOpen}
                              className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:bg-slate-50 hover:text-ink"
                            >
                              <MoreVertical className="size-4" />
                            </button>

                            {isMenuOpen && (
                              <>
                                <div
                                  className="fixed inset-0 z-20"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    setMenuOrderId(null)
                                  }}
                                  aria-hidden
                                />
                                <div
                                  className="absolute right-0 top-10 z-30 w-48 rounded-xl border border-line bg-white p-1.5 shadow-xl"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMenuOrderId(null)
                                      openOrderDetail(order)
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-ink"
                                  >
                                    <Eye className="size-3.5" />
                                    Lihat detail
                                  </button>
                                  {isActionable && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuOrderId(null)
                                        openCancelDialog(order)
                                      }}
                                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11.5px] font-semibold text-red-600 transition hover:bg-red-50"
                                    >
                                      <XCircle className="size-3.5" />
                                      Batalkan pesanan
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            <div className="border-t border-line">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                start={start}
                end={end}
                total={filteredOrders.length}
                onPageChange={setPage}
              />
            </div>
          </section>

          <div className="mt-4 space-y-3 xl:hidden">
            {pageOrders.map((order) => {
              const timeNote = getTimeNote(order)
              const isActionable =
                order.status === 'pending' || order.status === 'diproses'

              return (
                <article
                  key={order.id}
                  onClick={() => openOrderDetail(order)}
                  className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
                    order.status === 'dibatalkan'
                      ? 'border-red-100 bg-[#fff8f8]'
                      : order.isNew
                        ? 'border-primary/30 ring-1 ring-primary/10'
                        : 'border-line'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[12.5px] font-extrabold leading-snug text-ink">
                          {order.code}
                        </p>
                        {order.isNew && (
                          <span className="rounded bg-primary px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wide text-white">
                            Baru
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                        <Clock3 className="size-3.5" />
                        {order.receivedAt}
                        <span className={`font-medium ${timeNote.className}`}>{timeNote.text}</span>
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <div className="mt-3 flex items-start justify-between gap-3 border-t border-line/70 pt-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold leading-snug text-ink">
                        {order.customer}
                      </p>
                      <ServiceLine order={order} />
                      <p className="mt-1 text-[10.5px] text-slate-500">{order.phone}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[14px] font-extrabold leading-none text-ink">
                        {formatRupiah(order.total)}
                      </p>
                      <div className="mt-1.5 flex justify-end">
                        <PaymentPill order={order} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    {order.items.map((line) => (
                      <p key={line.name} className="text-[11.5px] leading-snug text-slate-700">
                        <span className="font-bold text-ink">{line.qty}x</span> {line.name}
                      </p>
                    ))}
                    {order.note && (
                      <p className="pt-1 text-[10px] leading-snug text-slate-500">
                        <span className="font-semibold">Catatan:</span> {order.note}
                      </p>
                    )}
                    {order.cancelReason && (
                      <p className="pt-1 text-[10px] font-medium leading-snug text-red-500">
                        <span className="font-bold">Alasan:</span> {order.cancelReason}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <PrimaryAction
                      order={order}
                      onComplete={handleCompleteOrder}
                      onOpenDetail={openOrderDetail}
                      fullWidth
                    />
                    {isActionable && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          openCancelDialog(order)
                        }}
                        className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-red-100 bg-red-50 px-3.5 text-[12px] font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </article>
              )
            })}

            <div className="rounded-2xl border border-line bg-white">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                start={start}
                end={end}
                total={filteredOrders.length}
                onPageChange={setPage}
              />
            </div>
          </div>
        </>
      )}

      <section className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#dfe5f5] bg-[#eef1fb] p-5 sm:flex-row sm:items-start">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#5b6bbf]">
          <ShieldCheck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-ink">Kebijakan Pemrosesan Tiket Kasir</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Hak akses staf terbatas pada pemrosesan antrean dan update status penjualan. Pembatalan
            tiket pesanan yang sudah lunas wajib disertai memo penjelasan tertulis minimal 10
            karakter untuk keperluan audit stok pergerakan shift.
          </p>
        </div>
        <span className="shrink-0 self-start rounded-lg bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-600">
          SOP Versi 2.4
        </span>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-8"
        >
          <button
            type="button"
            onClick={() => setToast(null)}
            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left shadow-lg ${
              toast.tone === 'danger'
                ? 'border-red-200 bg-[#fef2f2] text-red-700'
                : toast.tone === 'info'
                  ? 'border-[#dfe5f5] bg-[#eef1fb] text-[#4f46e5]'
                  : 'border-emerald-200 bg-[#ecfdf5] text-emerald-700'
            }`}
          >
            {toast.tone === 'danger' ? (
              <XCircle className="mt-0.5 size-4 shrink-0" />
            ) : toast.tone === 'info' ? (
              <Info className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="flex-1 text-[12px] font-semibold leading-relaxed">
              {toast.message}
            </span>
            <X className="mt-0.5 size-3.5 shrink-0 opacity-70" />
          </button>
        </div>
      )}

      {cancelTarget && (
        <StaffCancelOrderModal
          order={{
            code: cancelTarget.code,
            customer: cancelTarget.customer,
            serviceType: cancelTarget.serviceType,
            spot: cancelTarget.spot,
            paymentMethod: cancelTarget.paymentMethod,
            total: cancelTarget.total,
            items: cancelTarget.items,
          }}
          staffName={session.name}
          staffCode={staffShiftInfo.staffId}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
        />
      )}

    </div>
  )
}
