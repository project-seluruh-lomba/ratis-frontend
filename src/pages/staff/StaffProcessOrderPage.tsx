import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Coffee,
  Croissant,
  CupSoda,
  Info,
  PauseCircle,
  Play,
  QrCode,
  Receipt,
  RefreshCw,
  Settings2,
  Store,
  Target,
  TriangleAlert,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { getStaffSession } from '../../lib/staff-auth'
import { staffShiftInfo } from '../../lib/staff-dashboard-data'
import StaffCancelOrderModal from '../../components/staff/StaffCancelOrderModal'
import {
  getStaffProcessOrder,
  type StaffProcessOrder,
  type StaffProcessOrderItem,
} from '../../lib/staff-process-order-data'

type OrderStatus = StaffProcessOrder['status'] | 'selesai' | 'dibatalkan'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp${numberFormatter.format(value)}`
}

const automationSteps = [
  {
    id: 'print-ticket',
    title: 'Cetak Tiket Dapur & Bar Otomatis',
    description: 'KDS Barista & Bakery Display terhubung via LAN',
    defaultChecked: true,
  },
  {
    id: 'reduce-stock',
    title: 'Kurangi Stok Bahan Baku Persediaan',
    description: 'Potong stok susu (400ml), biji kopi (36g), sirup (30ml)',
    defaultChecked: true,
  },
  {
    id: 'send-notification',
    title: "Kirim Notifikasi Status 'Disiapkan'",
    description: 'Layar antrean lobby & WhatsApp pesan ke pelanggan',
    defaultChecked: true,
  },
  {
    id: 'high-priority',
    title: 'Prioritas Tinggi (VIP / Rush Order)',
    description: 'Naikkan ke antrean teratas KDS Barista & Dapur',
    defaultChecked: false,
  },
]

const statusBadgeMeta: Record<
  OrderStatus,
  { label: string; className: string; icon: LucideIcon }
> = {
  pending: {
    label: 'Status: Menunggu Diproses',
    className: 'border-amber-200 bg-[#fef3c7] text-[#b45309]',
    icon: Clock3,
  },
  diproses: {
    label: 'Status: Diproses',
    className: 'border-blue-200 bg-[#dbeafe] text-[#1d4ed8]',
    icon: RefreshCw,
  },
  selesai: {
    label: 'Status: Selesai',
    className: 'border-emerald-200 bg-[#dcfce7] text-[#15803d]',
    icon: CheckCircle2,
  },
  dibatalkan: {
    label: 'Status: Dibatalkan',
    className: 'border-red-200 bg-[#fee2e2] text-[#b91c1c]',
    icon: XCircle,
  },
}

const itemVisualMeta: Record<
  StaffProcessOrderItem['visual'],
  { icon: LucideIcon; className: string }
> = {
  coffee: { icon: Coffee, className: 'bg-[#f5e7d7] text-[#9a6a3f]' },
  croissant: { icon: Croissant, className: 'bg-[#f3ead8] text-[#a8793d]' },
  tea: { icon: CupSoda, className: 'bg-[#e8f0e4] text-[#5f7d4f]' },
}

export default function StaffProcessOrderPage() {
  const session = getStaffSession()
  const { id } = useParams()
  const order = getStaffProcessOrder(id)

  const [status, setStatus] = useState<OrderStatus>(order?.status ?? 'pending')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [automation, setAutomation] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(automationSteps.map((step) => [step.id, step.defaultChecked])),
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  if (!session) {
    return <Navigate to="/" replace />
  }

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

  const orderCode = order.code
  const totalPortions = order.items.reduce((total, item) => total + item.qty, 0)
  const statusBadge = statusBadgeMeta[status]
  const StatusIcon = statusBadge.icon
  const isActionable = status === 'pending' || status === 'diproses'

  const primaryLabel =
    status === 'pending'
      ? 'Konfirmasi & Mulai Proses'
      : status === 'diproses'
        ? 'Selesaikan Pesanan'
        : status === 'selesai'
          ? 'Pesanan Selesai'
          : 'Pesanan Dibatalkan'

  const actionNote =
    status === 'pending'
      ? "Status pesanan berubah menjadi 'Diproses' dan tiket dikirim ke stasiun kerja."
      : status === 'diproses'
        ? "Status pesanan berubah menjadi 'Selesai' dan pemasukan otomatis dibuat."
        : status === 'selesai'
          ? 'Pesanan selesai diproses.'
          : 'Pesanan dibatalkan dan stok sudah dikembalikan.'

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  function handlePrimaryAction() {
    if (status === 'pending') {
      setStatus('diproses')
      showToast(`Pesanan ${orderCode} berhasil diproses dan dikirim ke stasiun kerja.`)
      return
    }

    if (status === 'diproses') {
      setStatus('selesai')
      showToast(`Pesanan ${orderCode} selesai diproses. Pemasukan otomatis dibuat.`)
    }
  }

  function handleCancelOrder() {
    setStatus('dibatalkan')
    setCancelOpen(false)
    showToast(`Pesanan ${orderCode} dibatalkan. Stok sudah dikembalikan.`, 'danger')
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-32 pt-6 sm:px-8 lg:pb-8 lg:pt-7">
      <nav className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-slate-500">
        <span>Operasional Toko</span>
        <span className="text-slate-300">/</span>
        <Link to="/staff/pesanan" className="transition hover:text-primary">
          Pesanan
        </Link>
        <span className="text-slate-300">/</span>
        <span>{order.code}</span>
        <span className="text-slate-300">/</span>
        <span className="font-semibold text-ink">Proses Pesanan</span>
      </nav>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 items-center gap-2.5 sm:pt-1">
          <Link
            to={`/staff/pesanan/${order.id}`}
            aria-label="Kembali ke detail pesanan"
            className="flex size-11 items-center justify-center rounded-xl border border-line bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-primary/30 hover:text-primary"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <Link
            to={`/staff/pesanan/${order.id}`}
            className="max-w-[92px] text-[11px] font-semibold leading-snug text-slate-500 transition hover:text-primary"
          >
            Kembali ke Detail Pesanan
          </Link>
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="max-w-[680px] text-[26px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[32px]">
            Proses Pesanan: {order.code}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${statusBadge.className}`}
            >
              <StatusIcon className="size-3.5" />
              {statusBadge.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-[#ecfdf5] px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              {order.paymentLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1fb] px-3 py-1.5 text-[11px] font-semibold text-[#5b6bbf]">
              <Target className="size-3.5" />
              Target SLA: {order.targetMinutes} Menit
            </span>
          </div>

          <p className="mt-3 max-w-[560px] text-[12.5px] leading-relaxed text-slate-500">
            Verifikasi ketersediaan bahan, stasiun penyajian, dan teruskan tiket ke Barista &amp;
            Dapur.
          </p>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#e6f7f4] text-primary">
                <Store className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">
                  Informasi Antrean &amp; Pelanggan
                </h2>
                <p className="mt-1 text-[11.5px] text-slate-500">
                  ID Transaksi Kasir {order.ticketId} • {order.shift}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] px-3 py-1.5 text-[10.5px] font-bold text-[#2563eb]">
                <Store className="size-3.5" />
                {order.fulfillmentLabel}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Nama Pelanggan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {order.customer}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{order.phone}</p>
              </div>
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Waktu Pemesanan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {order.receivedAt}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#c2842b]">
                  <Clock3 className="size-3" />
                  Masuk {order.minutesAgo} menit lalu
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Metode Pengambilan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {order.pickupMethod}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="size-3" />
                  Telah Terverifikasi Kasir
                </p>
              </div>
            </div>

            <div className="mt-4 flex gap-3 rounded-xl border border-[#fde9b8] bg-[#fffbeb] p-4">
              <Info className="mt-0.5 size-4 shrink-0 text-[#d9a441]" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#b45309]">
                    Catatan Khusus Pelanggan
                  </p>
                  <p className="text-[10.5px] font-semibold text-[#c2842b]">
                    Wajib Diperhatikan
                  </p>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-700">
                  {order.note}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                <ClipboardCheck className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">
                  Verifikasi Item Pesanan &amp; Alokasi Stasiun
                </h2>
                <p className="mt-1 max-w-[420px] text-[11.5px] leading-relaxed text-slate-500">
                  Pastikan bahan tersedia sebelum mendistribusikan ke KDS Display.
                </p>
              </div>
              <span className="inline-flex items-center rounded-lg bg-[#d9f4ef] px-3 py-1.5 text-[10.5px] font-bold text-primary">
                Total {order.items.length} Menu ({totalPortions} Porsi)
              </span>
            </div>

            <div className="mt-5 divide-y divide-line">
              {order.items.map((item) => {
                const visual = itemVisualMeta[item.visual]
                const ItemIcon = visual.icon

                return (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex gap-3">
                      <div className="relative shrink-0">
                        <span
                          className={`flex size-16 items-center justify-center rounded-xl ${visual.className}`}
                        >
                          <ItemIcon className="size-7" />
                        </span>
                        <span className="absolute -left-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-md border border-line bg-white px-1 text-[10px] font-extrabold text-ink shadow-sm">
                          {item.qty}x
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
                          <p className="text-[14.5px] font-bold leading-snug text-ink">
                            {item.name}
                          </p>
                          <span className="rounded bg-[#eef4ff] px-1.5 py-0.5 text-[8.5px] font-bold leading-snug text-[#2563eb]">
                            {item.category}
                          </span>
                          <span className="text-[9.5px] text-slate-400">•</span>
                          <span className="text-[9.5px] text-slate-500">{item.station}</span>
                          <div className="ml-auto text-right">
                            <p className="text-[15px] font-extrabold leading-none tracking-tight text-ink">
                              {formatRupiah(item.lineTotal)}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              @{formatRupiah(item.unitPrice)} / {item.unitLabel}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.options.map((option) => (
                            <span
                              key={option}
                              className="rounded border border-line bg-white px-1.5 py-0.5 text-[9.5px] font-medium leading-snug text-slate-600"
                            >
                              {option}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-col gap-2 border-t border-dashed border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="flex min-w-0 items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>
                          <span className="font-bold text-ink">Bahan Tersedia:</span>{' '}
                          {item.stockNote}
                        </span>
                      </p>
                      <p className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                        <span className="flex size-3.5 items-center justify-center rounded-[4px] bg-emerald-600 text-white">
                          <Check className="size-2.5" />
                        </span>
                        {item.packaging}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                <Settings2 className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">
                  Otomasi &amp; Alur Operasional Sistem
                </h2>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                  Sesuaikan tindakan yang terintegrasi saat pesanan resmi dijalankan.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {automationSteps.map((step) => {
                const checked = automation[step.id]

                return (
                  <button
                    key={step.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() =>
                      setAutomation((current) => ({ ...current, [step.id]: !current[step.id] }))
                    }
                    className="flex items-start gap-2.5 rounded-xl border border-line bg-[#f8fafc] p-3.5 text-left transition hover:border-primary/25"
                  >
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-transparent'
                      }`}
                    >
                      <Check className="size-3.5" />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-[11.5px] font-bold leading-snug ${
                          checked ? 'text-emerald-800' : 'text-slate-600'
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="mt-1 block text-[10.5px] leading-relaxed text-slate-500">
                        {step.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft/60 text-primary">
                <Receipt className="size-4" />
              </span>
              <h2 className="min-w-0 flex-1 text-[16px] font-extrabold leading-snug tracking-tight text-ink">
                Ringkasan Eksekusi
              </h2>
              <span className="w-[104px] shrink-0 break-all rounded-lg bg-[#eef4ff] px-2 py-1.5 text-[10px] font-bold leading-snug text-[#2563eb]">
                {order.code}
              </span>
            </div>

            <dl className="mt-4 space-y-3 text-[11.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Total Jumlah Menu</dt>
                <dd className="text-right font-bold text-ink">
                  {order.items.length} Menu ({totalPortions} Porsi)
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Waktu Masuk Tiket</dt>
                <dd className="text-right font-bold text-ink">{order.receivedAt}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Target Siap Saji</dt>
                <dd className="flex items-center gap-1 text-right font-bold text-[#c2842b]">
                  <Clock3 className="size-3" />
                  {order.targetTime} ({order.targetMinutes} Mnt)
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-slate-500">Staf Pemroses</dt>
                <dd className="min-w-0 truncate text-right font-bold text-ink">
                  {session.name} ({staffShiftInfo.staffId})
                </dd>
              </div>
            </dl>

            <div className="mt-4 rounded-xl bg-[#f8fafc] p-3">
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <p className="font-semibold text-slate-500">Kelengkapan Bahan &amp; Setup</p>
                <p className="font-extrabold text-emerald-600">{order.completenessPercent}% Siap</p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e2e8f0]">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${order.completenessPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-line pt-4 text-[11.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-slate-500">Subtotal Transaksi</p>
                <p className="font-bold text-ink">{formatRupiah(order.subtotal)}</p>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-slate-500">Pajak PB1 (10%)</p>
                <p className="font-semibold text-emerald-600">{order.taxNote}</p>
              </div>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <p className="text-[12.5px] font-bold text-ink">Total Tagihan</p>
              <p className="text-[24px] font-extrabold leading-none tracking-tight text-primary">
                {formatRupiah(order.total)}
              </p>
            </div>

            <div className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#ecfdf5] px-3 text-[10px] font-bold text-emerald-700">
              <QrCode className="size-3.5" />
              Status Pembayaran: {order.paymentLabel.toUpperCase()}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft/60 text-primary">
                <RefreshCw className="size-4" />
              </span>
              <h2 className="min-w-0 flex-1 text-[16px] font-extrabold leading-snug tracking-tight text-ink">
                Aksi Konfirmasi Operasional
              </h2>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Memulai pesanan akan mengirim detail tiket ke printer thermal bar, layar KDS Dapur,
              dan mengunci stok.
            </p>

            {status === 'selesai' && (
              <div className="mt-3 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[10.5px] leading-relaxed text-emerald-800">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Pesanan selesai diproses.
              </div>
            )}

            {status === 'dibatalkan' && (
              <div className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-800">
                <XCircle className="mt-0.5 size-4 shrink-0 text-red-500" />
                Pesanan dibatalkan. Stok sudah dikembalikan.
              </div>
            )}

            <button
              type="button"
              onClick={handlePrimaryAction}
              disabled={!isActionable}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              {status === 'selesai' ? (
                <CheckCircle2 className="size-4" />
              ) : status === 'dibatalkan' ? (
                <XCircle className="size-4" />
              ) : (
                <Play className="size-4" />
              )}
              {primaryLabel}
            </button>
            <p className="mt-2 text-center text-[9.5px] leading-relaxed text-slate-400">
              {actionNote}
            </p>

            <button
              type="button"
              disabled={!isActionable}
              onClick={() =>
                showToast('Draf pesanan disimpan sementara. Anda dapat melanjutkan nanti.', 'info')
              }
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[11.5px] font-semibold text-ink transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PauseCircle className="size-3.5" />
              Simpan Draf / Tunda Sesaat
            </button>

            <button
              type="button"
              disabled={!isActionable}
              onClick={() => setCancelOpen(true)}
              className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#fecaca] bg-white px-4 text-[11.5px] font-semibold text-[#dc2626] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="size-3.5" />
              Batalkan Pesanan Ini
            </button>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <div className="flex items-start gap-1.5">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-[9.5px] text-slate-500">KDS Barista:</p>
                  <p className="text-[10px] font-bold text-ink">Terhubung</p>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-[9.5px] text-slate-500">Printer LAN:</p>
                  <p className="text-[10px] font-bold text-ink">Siap</p>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {isActionable && (
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a45] text-[12.5px] font-bold text-white transition hover:bg-[#093d39]"
          >
            <Play className="size-4" />
            {primaryLabel}
          </button>
        </div>
      )}

      {cancelOpen && (
        <StaffCancelOrderModal
          order={{
            code: order.code,
            customer: order.customer,
            serviceType: order.fulfillmentLabel.split(' • ')[0] ?? 'Takeaway',
            spot: order.fulfillmentLabel.split(' • ')[1] ?? order.pickupMethod,
            paymentMethod: order.paymentMethod,
            total: order.total,
            items: order.items,
          }}
          staffName={session.name}
          staffCode={staffShiftInfo.staffId}
          onClose={() => setCancelOpen(false)}
          onConfirm={handleCancelOrder}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-36 right-4 z-[60] flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] font-medium shadow-lg sm:bottom-20 lg:bottom-6 lg:right-6 ${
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
