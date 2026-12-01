import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Coffee,
  Copy,
  Croissant,
  CupSoda,
  Donut,
  History,
  Info,
  Lock,
  MapPin,
  Phone,
  Play,
  Printer,
  ShieldCheck,
  TriangleAlert,
  UtensilsCrossed,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { getStaffSession } from '../../lib/staff-auth'
import { staffShiftInfo } from '../../lib/staff-dashboard-data'
import StaffConfirmProcessModal from '../../components/staff/StaffConfirmProcessModal'
import StaffCancelOrderModal from '../../components/staff/StaffCancelOrderModal'
import {
  getStaffOrderDetail,
  staffOrderBusinessDateLabel,
  type StaffOrderDetail,
  type StaffOrderDetailItemVisual,
} from '../../lib/staff-order-detail-data'
import type { StaffOrderListStatus } from '../../lib/staff-order-list-data'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

type TimelineState = 'done' | 'active' | 'upcoming' | 'cancelled'

type TimelineEntry = {
  id: string
  title: string
  description: string
  time?: string
  state: TimelineState
  badge?: string
}

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp ${numberFormatter.format(value)}`
}

function shiftTime(time: string, minutes: number) {
  const clock = time.replace(' WIB', '').replace('.', ':')
  const [hours, mins] = clock.split(':').map(Number)
  const total = hours * 60 + mins + minutes
  const hour = Math.floor(total / 60) % 24
  const minute = total % 60

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} WIB`
}

const statusMeta: Record<
  StaffOrderListStatus,
  {
    label: string
    badgeClassName: string
    icon: LucideIcon
    urgencyLabel: string
    urgencyClassName: string
  }
> = {
  pending: {
    label: 'Pending (Menunggu Konfirmasi)',
    badgeClassName: 'border-amber-200 bg-[#fef3c7] text-[#b45309]',
    icon: Clock3,
    urgencyLabel: 'Perlu Diproses Segera',
    urgencyClassName: 'border-red-200 bg-[#fee2e2] text-[#b91c1c]',
  },
  diproses: {
    label: 'Sedang Diproses',
    badgeClassName: 'border-blue-200 bg-[#dbeafe] text-[#1d4ed8]',
    icon: Play,
    urgencyLabel: 'Perlu Diselesaikan',
    urgencyClassName: 'border-blue-200 bg-[#eff6ff] text-[#1d4ed8]',
  },
  selesai: {
    label: 'Selesai',
    badgeClassName: 'border-emerald-200 bg-[#dcfce7] text-[#15803d]',
    icon: CheckCircle2,
    urgencyLabel: 'Pesanan Selesai',
    urgencyClassName: 'border-emerald-200 bg-[#ecfdf5] text-emerald-700',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    badgeClassName: 'border-red-200 bg-[#fee2e2] text-[#b91c1c]',
    icon: XCircle,
    urgencyLabel: 'Stok Dikembalikan',
    urgencyClassName: 'border-red-200 bg-[#fef2f2] text-[#b91c1c]',
  },
}

const itemVisualMeta: Record<
  StaffOrderDetailItemVisual,
  { icon: LucideIcon; className: string }
> = {
  coffee: { icon: Coffee, className: 'bg-[#f5e7d7] text-[#9a6a3f]' },
  croissant: { icon: Croissant, className: 'bg-[#f3ead8] text-[#a8793d]' },
  tea: { icon: CupSoda, className: 'bg-[#e8f0e4] text-[#5f7d4f]' },
  donut: { icon: Donut, className: 'bg-[#fce7f3] text-[#be185d]' },
}

const timelineStateMeta: Record<
  TimelineState,
  { circleClassName: string; titleClassName: string; icon: LucideIcon }
> = {
  done: {
    circleClassName: 'bg-emerald-600 text-white',
    titleClassName: 'text-ink',
    icon: Check,
  },
  active: {
    circleClassName: 'bg-[#0b4a45] text-white',
    titleClassName: 'text-ink',
    icon: Check,
  },
  upcoming: {
    circleClassName: 'border border-line bg-white text-slate-400',
    titleClassName: 'text-slate-400',
    icon: Clock3,
  },
  cancelled: {
    circleClassName: 'bg-red-500 text-white',
    titleClassName: 'text-red-600',
    icon: X,
  },
}

function buildTimeline(
  order: StaffOrderDetail,
  status: StaffOrderListStatus,
  staffName: string,
  cancelReason: string,
  destination: string,
): TimelineEntry[] {
  const queueTime = shiftTime(order.receivedAt, 2)
  const finishTime = shiftTime(order.receivedAt, 8)
  const createdTime = order.receivedAt.replace('.', ':')

  const created: TimelineEntry = {
    id: 'created',
    title: 'Pesanan Berhasil Dibuat',
    time: createdTime,
    description: `Pelanggan membuat pesanan melalui ${order.orderMethod}. Sistem memotong stok sementara.`,
    state: 'done',
  }

  const queue: TimelineEntry = {
    id: 'queue',
    title: 'Masuk Antrean Kasir',
    time: queueTime,
    description:
      status === 'pending'
        ? `Notifikasi diterima oleh staf kasir on-duty (${staffName}). Menunggu verifikasi persiapan.`
        : `Pesanan diverifikasi oleh staf kasir on-duty (${staffName}) dan diteruskan ke stasiun kerja.`,
    state: status === 'pending' ? 'active' : 'done',
    badge: status === 'pending' ? 'Aktif Saat Ini' : undefined,
  }

  if (status === 'dibatalkan') {
    return [
      created,
      queue,
      {
        id: 'cancelled',
        title: 'Pesanan Dibatalkan',
        time: finishTime,
        description: `Pesanan dibatalkan dengan alasan "${cancelReason}". Stok sudah dikembalikan.`,
        state: 'cancelled',
      },
    ]
  }

  const rationState: TimelineState =
    status === 'diproses' ? 'active' : status === 'selesai' ? 'done' : 'upcoming'

  const ration: TimelineEntry = {
    id: 'ration',
    title: 'Proses Racikan & Dapur',
    time: status === 'selesai' ? finishTime : undefined,
    description:
      rationState === 'upcoming'
        ? 'Barista akan meracik pesanan minuman dan menyiapkan pastry sesuai instruksi pelanggan.'
        : 'Barista meracik pesanan minuman dan menyiapkan pastry sesuai instruksi pelanggan.',
    state: rationState,
    badge:
      rationState === 'active'
        ? 'Aktif Saat Ini'
        : rationState === 'upcoming'
          ? 'Menunggu Tindakan'
          : undefined,
  }

  const delivered: TimelineEntry = {
    id: 'delivered',
    title: 'Pesanan Selesai & Diserahkan',
    time: status === 'selesai' ? finishTime : undefined,
    description:
      status === 'selesai'
        ? 'Pesanan selesai diproses dan diserahkan kepada pelanggan.'
        : `Pesanan siap di ${destination} dan diserahkan kepada pelanggan.`,
    state: status === 'selesai' ? 'done' : 'upcoming',
  }

  return [created, queue, ration, delivered]
}

export default function StaffOrderDetailPage() {
  const session = getStaffSession()
  const { id } = useParams()
  const order = getStaffOrderDetail(id)

  const [status, setStatus] = useState<StaffOrderListStatus>(order?.status ?? 'pending')
  const [cancelReason, setCancelReason] = useState(order?.cancelReason ?? '')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [processOpen, setProcessOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!cancelOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setCancelOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cancelOpen])

  if (!session) return null

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:px-8">
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <TriangleAlert className="mx-auto size-8 text-amber-500" />
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-ink">
            Pesanan tidak ditemukan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Data pesanan yang Anda buka tidak tersedia atau sudah tidak aktif. Silakan kembali ke
            daftar pesanan.
          </p>
          <Link
            to="/staff/pesanan"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0b4a45] px-5 text-[12.5px] font-semibold text-white transition hover:bg-[#093d39]"
          >
            <ArrowLeft className="size-4" />
            Kembali ke Daftar Pesanan
          </Link>
        </div>
      </div>
    )
  }

  const orderTotal = order.subtotal + order.tax
  const statusBadge = statusMeta[status]
  const StatusIcon = statusBadge.icon
  const isActionable = status === 'pending' || status === 'diproses'
  const targetTime = shiftTime(order.receivedAt, 12)
  const timeline = buildTimeline(order, status, session.name, cancelReason, order.spot)

  const timeSuffix =
    status === 'pending' || status === 'diproses'
      ? `${order.minutesAgo ?? 0} menit lalu`
      : status === 'selesai'
        ? 'selesai'
        : 'dibatalkan'

  const paymentLine =
    status === 'dibatalkan'
      ? `Dana dikembalikan via Tunai (Ref: ${order.paymentRef})`
      : `Lunas via ${order.paymentMethod} (Ref: ${order.paymentRef})`

  const primaryLabel =
    status === 'pending'
      ? 'Proses Pesanan Sekarang'
      : status === 'diproses'
        ? 'Selesaikan Pesanan'
        : status === 'selesai'
          ? 'Pesanan Selesai'
          : 'Pesanan Dibatalkan'

  const PrimaryIcon: LucideIcon =
    status === 'pending'
      ? Play
      : status === 'diproses'
        ? Check
        : status === 'selesai'
          ? CheckCircle2
          : XCircle

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  function handlePrimaryAction() {
    if (status === 'pending') {
      setProcessOpen(true)
      return
    }

    if (status === 'diproses') {
      setStatus('selesai')
      showToast(`Pesanan ${order?.code} selesai diproses.`)
    }
  }

  async function handleCopyCode() {
    if (!order) return
    if (!navigator.clipboard) {
      showToast(`Kode pesanan: ${order.code}`, 'info')
      return
    }

    try {
      await navigator.clipboard.writeText(order.code)
      showToast('Kode pesanan disalin ke papan klip.')
    } catch {
      showToast(`Kode pesanan: ${order.code}`, 'info')
    }
  }

  function handleConfirmProcess() {
    setProcessOpen(false)
    setStatus('diproses')
    showToast(`Pesanan ${order?.code} diproses dan dikirim ke stasiun kerja.`)
  }

  function handleConfirmCancel(reason: string) {
    setCancelReason(reason)
    setStatus('dibatalkan')
    setCancelOpen(false)
    showToast(`Pesanan ${order?.code} dibatalkan. Stok sudah dikembalikan.`, 'danger')
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-44 pt-6 sm:px-8 lg:pb-10 lg:pt-7">
      <Link
        to="/staff/pesanan"
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[12px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-primary/30 hover:text-primary"
      >
        <ArrowLeft className="size-4" />
        Kembali ke Daftar Pesanan
      </Link>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            {order.code}
          </h1>
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Salin kode pesanan"
            title="Salin kode pesanan"
            className="flex size-8 items-center justify-center rounded-lg border border-line bg-white text-slate-400 transition hover:border-primary/30 hover:text-primary"
          >
            <Copy className="size-3.5" />
          </button>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${statusBadge.badgeClassName}`}
          >
            <StatusIcon className="size-3.5" />
            {statusBadge.label}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold ${statusBadge.urgencyClassName}`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {statusBadge.urgencyLabel}
          </span>
        </div>
        <p className="mt-2 text-[11.5px] text-slate-500">
          {staffOrderBusinessDateLabel} <span className="text-slate-300">•</span>{' '}
          {order.receivedAt}{' '}
          <span className="text-slate-400">({timeSuffix})</span>
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-2xl border border-line border-l-[3px] border-l-primary bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                  <MapPin className="size-5" />
                </span>
                <h2 className="min-w-0 flex-1 text-[18px] font-extrabold leading-snug tracking-tight text-ink sm:text-[20px]">
                  Informasi Pelanggan &amp; Pengambilan
                </h2>
                <span className="rounded-full bg-[#d9f4ef] px-3 py-1.5 text-[10.5px] font-bold text-primary">
                  {order.spot}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl bg-[#f8fafc] p-4">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Nama Pelanggan
                  </p>
                  <div className="mt-2 flex items-center gap-2.5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-[11px] font-bold text-white">
                      {order.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold leading-snug text-ink">
                        {order.customer}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[9.5px] font-medium text-emerald-600">
                        <CheckCircle2 className="size-3" />
                        Terverifikasi QRIS Kasir
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#f8fafc] p-4">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Nomor WhatsApp / Kontak
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-bold text-ink">{order.phone}</p>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`Menghubungi ${order.customer} via WhatsApp.`, 'info')
                      }
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-[10px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      <Phone className="size-3" />
                      Hubungi
                    </button>
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Koordinasi pesanan &amp; perubahan racikan
                  </p>
                </div>

                <div className="rounded-xl bg-[#f8fafc] p-4">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Tipe Pengambilan &amp; Lokasi
                  </p>
                  <p className="mt-2 text-[12.5px] font-bold leading-snug text-ink">
                    {order.serviceLabel}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">
                    {session.storeName} Cabang Utama
                  </p>
                </div>

                <div className="rounded-xl bg-[#f8fafc] p-4">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                    Target Waktu Saji (SLA)
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
                    <Clock3 className="size-3.5 text-primary" />
                    10 Menit (Maks. {targetTime})
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-slate-500">
                    Standar operasional barista bar
                  </p>
                </div>
              </div>

              {order.note && (
                <div className="mt-4 rounded-xl border border-[#fde9b8] bg-[#fffbeb] p-4">
                  <div className="flex items-center gap-2">
                    <Info className="size-4 shrink-0 text-[#d9a441]" />
                    <p className="text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-[#b45309]">
                      Catatan Khusus Pelanggan
                    </p>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-slate-700">
                    &ldquo;{order.note}&rdquo;
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                <UtensilsCrossed className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[18px] font-extrabold leading-snug tracking-tight text-ink sm:text-[20px]">
                  Rincian Item Menu ({order.itemCount} Item)
                </h2>
              </div>
              <p className="text-[10.5px] text-slate-500">Dibuat via QR {order.serviceType}</p>
            </div>

            <div className="mt-5 space-y-2">
              {order.items.map((item) => {
                const visual = itemVisualMeta[item.visual]
                const ItemIcon = visual.icon

                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-xl bg-[#f8fafc] p-3.5"
                  >
                    <span
                      className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${visual.className}`}
                    >
                      <ItemIcon className="size-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <p className="text-[12.5px] font-bold leading-snug text-ink">
                          {item.name}
                        </p>
                        <span className="text-[9.5px] text-slate-400">{item.sku}</span>
                      </div>
                      {item.note && (
                        <p className="mt-1 text-[10px] font-medium leading-snug text-emerald-700">
                          {item.note}
                        </p>
                      )}
                      {item.instruction && (
                        <p className="mt-1 text-[10px] font-medium leading-snug text-[#c2842b]">
                          {item.instruction}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[10px] text-slate-500">
                        {item.qty}x @ {formatRupiah(item.unitPrice)}
                      </p>
                      <p className="mt-0.5 text-[13px] font-extrabold tracking-tight text-ink">
                        {formatRupiah(item.qty * item.unitPrice)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 rounded-xl bg-[#f8fafc] p-4">
              <div className="space-y-2 text-[11.5px]">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-slate-500">Subtotal Produk ({order.itemCount} item)</p>
                  <p className="font-bold text-ink">{formatRupiah(order.subtotal)}</p>
                </div>
                {order.tax > 0 && (
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-slate-500">Pajak Restoran PB1 (10%)</p>
                    <p className="font-bold text-ink">{formatRupiah(order.tax)}</p>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
                <div>
                  <p className="text-[12px] font-bold text-ink">Total Pembayaran</p>
                  <p
                    className={`mt-0.5 text-[10.5px] font-medium ${
                      status === 'dibatalkan' ? 'text-red-600' : 'text-emerald-600'
                    }`}
                  >
                    {paymentLine}
                  </p>
                </div>
                <p className="text-[26px] font-extrabold leading-none tracking-tight text-primary">
                  {formatRupiah(orderTotal)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#eef1fb] px-4 py-3">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-[#5b6bbf]" />
              <p className="text-[10.5px] leading-relaxed text-slate-600">
                Pembayaran dilakukan di luar sistem. Staf tidak dapat mengubah item atau total
                nominal pembayaran setelah pesanan tercatat.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                <History className="size-5" />
              </span>
              <h2 className="min-w-0 flex-1 text-[18px] font-extrabold leading-snug tracking-tight text-ink sm:text-[20px]">
                Riwayat &amp; Alur Status Pesanan
              </h2>
              <p className="text-[10.5px] text-slate-500">Audit Log Real-time</p>
            </div>

            <div className="relative mt-5">
              <span className="absolute bottom-3 left-[13px] top-3 w-px bg-line" aria-hidden />
              <ul className="space-y-5">
                {timeline.map((entry) => {
                  const meta = timelineStateMeta[entry.state]
                  const EntryIcon = meta.icon

                  return (
                    <li key={entry.id} className="relative pl-10">
                      <span
                        className={`absolute left-0 top-0 z-10 flex size-7 items-center justify-center rounded-full ${meta.circleClassName}`}
                      >
                        <EntryIcon className="size-3.5" />
                      </span>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className={`text-[12px] font-bold leading-snug ${meta.titleClassName}`}>
                          {entry.title}
                        </p>
                        {entry.badge && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              entry.state === 'active'
                                ? 'bg-[#d9f4ef] text-primary'
                                : 'bg-[#f1f5f9] text-slate-500'
                            }`}
                          >
                            {entry.badge}
                          </span>
                        )}
                        {entry.time && (
                          <span className="ml-auto text-[10px] text-slate-400">{entry.time}</span>
                        )}
                      </div>
                      <p
                        className={`mt-0.5 text-[10.5px] leading-relaxed ${
                          entry.state === 'cancelled' ? 'text-red-600' : 'text-slate-500'
                        }`}
                      >
                        {entry.description}
                      </p>
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-[104px]">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-600">
                Aksi Operasional
              </h2>
              <span
                className={`size-2.5 rounded-full ${
                  status === 'pending'
                    ? 'bg-amber-500'
                    : status === 'diproses'
                      ? 'bg-blue-500'
                      : status === 'selesai'
                        ? 'bg-emerald-500'
                        : 'bg-red-500'
                }`}
              />
            </div>

            <div className="mt-4 rounded-xl bg-[#f4f7fb] p-4 text-center">
              <p className="text-[10px] font-semibold text-slate-500">Total Tagihan Pesanan</p>
              <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight text-ink">
                {formatRupiah(orderTotal)}
              </p>
              <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-3 py-1 text-[10px] font-bold text-emerald-700">
                <CheckCircle2 className="size-3" />
                {status === 'dibatalkan' ? 'Pengembalian Tunai' : `Lunas via ${order.paymentMethod}`}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePrimaryAction}
              disabled={!isActionable}
              className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[12.5px] font-bold transition ${
                isActionable
                  ? 'bg-[#0b4a45] text-white hover:bg-[#093d39]'
                  : status === 'selesai'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-600'
              } disabled:cursor-default`}
            >
              <PrimaryIcon className="size-4" />
              {primaryLabel}
            </button>

            {isActionable && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#fef2f2] text-[12px] font-bold text-[#b91c1c] transition hover:bg-[#fee2e2]"
              >
                <XCircle className="size-4" />
                Batalkan Pesanan
              </button>
            )}

            {status === 'selesai' && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-100 bg-[#ecfdf5] p-3.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <p className="text-[11px] font-semibold leading-relaxed text-emerald-700">
                  Pesanan selesai diproses.
                </p>
              </div>
            )}

            {status === 'dibatalkan' && (
              <div className="mt-3 rounded-xl border border-red-100 bg-red-50 p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-red-600">
                  Alasan Pembatalan
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-red-700">
                  {cancelReason || order.cancelReason}
                </p>
                <p className="mt-1.5 text-[10px] font-semibold text-red-600">
                  Stok sudah dikembalikan.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => showToast('Tiket pesanan dikirim ke printer dapur.')}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-[11.5px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary"
            >
              <Printer className="size-4" />
              Cetak Tiket Pesanan / Dapur
            </button>

            <div className="mt-4 rounded-xl bg-[#eef1fb] p-3.5">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#4f46e5]">
                <ShieldCheck className="size-3.5" />
                Wewenang Kasir
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                Peran staf kasir berwenang memproses, menyelesaikan, atau membatalkan pesanan
                sesuai SOP operasional toko.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Detail Sesi Kasir
            </h2>
            <dl className="mt-4 space-y-3 text-[11px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Staf Bertugas</dt>
                <dd className="text-right font-bold text-ink">{session.name} (Kasir 01)</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Terminal POS</dt>
                <dd className="text-right font-bold text-ink">POS-UTAMA-A</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-slate-500">Metode Order</dt>
                <dd className="min-w-0 text-right font-bold text-ink">{order.orderMethod}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      {isActionable && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.06em] text-slate-500">
                Total Tagihan
              </p>
              <p className="text-[16px] font-extrabold leading-tight text-ink">
                {formatRupiah(orderTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="ml-auto flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12px] font-bold text-white transition hover:bg-[#093d39]"
            >
              <PrimaryIcon className="size-4" />
              {status === 'pending' ? 'Proses Pesanan' : 'Selesaikan'}
            </button>
          </div>
        </div>
      )}

      {processOpen && (
        <StaffConfirmProcessModal
          order={order}
          staffName={session.name}
          onClose={() => setProcessOpen(false)}
          onConfirm={handleConfirmProcess}
        />
      )}

      {cancelOpen && (
        <StaffCancelOrderModal
          order={{
            code: order.code,
            customer: order.customer,
            serviceType: order.serviceType,
            spot: order.spot,
            paymentMethod: order.paymentMethod,
            total: orderTotal,
            items: order.items,
          }}
          staffName={session.name}
          staffCode={staffShiftInfo.staffId}
          onClose={() => setCancelOpen(false)}
          onConfirm={handleConfirmCancel}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-32 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border p-3.5 shadow-lg sm:left-auto sm:right-4 sm:translate-x-0 lg:bottom-6 lg:right-6 ${
            toast.tone === 'danger'
              ? 'border-red-200 bg-[#fef2f2] text-red-700'
              : toast.tone === 'info'
                ? 'border-[#dfe5f5] bg-[#eef1fb] text-[#4f46e5]'
                : 'border-emerald-200 bg-[#ecfdf5] text-emerald-700'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {toast.tone === 'danger' ? (
              <XCircle className="mt-0.5 size-4 shrink-0" />
            ) : toast.tone === 'info' ? (
              <Info className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            )}
            <p className="text-[12px] font-semibold leading-relaxed">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  )
}
