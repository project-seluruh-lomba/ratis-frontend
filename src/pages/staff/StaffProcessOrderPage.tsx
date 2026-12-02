import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Info,
  MapPin,
  Package,
  Phone,
  Play,
  ReceiptText,
  RefreshCw,
  TriangleAlert,
  UserRound,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import StaffCancelOrderModal from '../../components/staff/StaffCancelOrderModal'
import { staffApi } from '../../lib/api/services'
import type { OrderStatus, StaffOrderDetail } from '../../lib/api/types'
import { getStaffSession } from '../../lib/staff-auth'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp${numberFormatter.format(value)}`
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

function serviceLabel(order: StaffOrderDetail) {
  const normalized = order.fulfillment.toLowerCase()
  if (normalized.includes('dine')) return 'Dine-in'
  if (normalized.includes('kirim')) return 'Dikirim'
  return 'Pick-up'
}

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

export default function StaffProcessOrderPage() {
  const session = getStaffSession()
  const { id } = useParams()
  const navigate = useNavigate()

  const [order, setOrder] = useState<StaffOrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  const loadOrder = useCallback(async () => {
    if (!id) return
    try {
      const result = await staffApi.order(id)
      setOrder(result)
      setError(null)
    } catch (err: any) {
      setError(
        err?.statusCode === 404
          ? 'Pesanan tidak ditemukan'
          : err?.userMessage || 'Gagal memuat pesanan.',
      )
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadOrder()
  }, [loadOrder])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  if (!session) {
    return <Navigate to="/" replace />
  }

  const readOnly = session.storeStatus !== 'aktif'

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  async function primaryAction() {
    if (!order || readOnly || busy) return
    if (order.status === 'pending') {
      setBusy(true)
      try {
        const updated = await staffApi.updateOrderStatus(order.id, { status: 'diproses' })
        setOrder(updated)
        showToast(`Pesanan ${order.code} berhasil diproses dan dikirim ke stasiun kerja.`)
        window.dispatchEvent(new Event('ratis:staff-data-changed'))
      } catch (err: any) {
        if (err?.statusCode === 409) {
          showToast('Status pesanan sudah berubah. Memuat ulang data.', 'info')
          await loadOrder()
        } else {
          showToast(err?.userMessage || 'Gagal memproses pesanan.', 'danger')
        }
      } finally {
        setBusy(false)
      }
      return
    }

    if (order.status === 'diproses') {
      setBusy(true)
      try {
        const updated = await staffApi.updateOrderStatus(order.id, { status: 'selesai' })
        setOrder(updated)
        showToast(`Pesanan ${order.code} selesai diproses. Pemasukan otomatis dibuat.`)
        window.dispatchEvent(new Event('ratis:staff-data-changed'))
      } catch (err: any) {
        if (err?.statusCode === 409) {
          showToast('Status pesanan sudah berubah. Memuat ulang data.', 'info')
          await loadOrder()
        } else {
          showToast(err?.userMessage || 'Gagal menyelesaikan pesanan.', 'danger')
        }
      } finally {
        setBusy(false)
      }
    }
  }

  async function confirmCancel(reason: string) {
    if (!order || readOnly) return
    try {
      const updated = await staffApi.updateOrderStatus(order.id, {
        status: 'dibatalkan',
        reason,
      })
      setOrder(updated)
      setCancelOpen(false)
      showToast(`Pesanan ${order.code} dibatalkan. Stok sudah dikembalikan.`, 'danger')
      window.dispatchEvent(new Event('ratis:staff-data-changed'))
    } catch (err: any) {
      setCancelOpen(false)
      if (err?.statusCode === 409) {
        showToast('Status pesanan sudah berubah. Memuat ulang data.', 'info')
        await loadOrder()
      } else {
        showToast(err?.userMessage || 'Gagal membatalkan pesanan.', 'danger')
      }
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-8">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 h-10 w-96 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-[420px] animate-pulse rounded-2xl border border-line bg-white" />
          <div className="h-[420px] animate-pulse rounded-2xl border border-line bg-white" />
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:px-8">
        <div className="rounded-2xl border border-line bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <TriangleAlert className="mx-auto size-8 text-amber-500" />
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-ink">{error}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Data pesanan yang Anda buka tidak tersedia atau sudah tidak aktif.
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

  const badge = statusBadgeMeta[order.status]
  const StatusIcon = badge.icon
  const isActionable = order.status === 'pending' || order.status === 'diproses'
  const totalPortions = order.items.reduce((total, item) => total + item.qty, 0)

  const primaryLabel =
    order.status === 'pending'
      ? 'Konfirmasi & Mulai Proses'
      : order.status === 'diproses'
        ? 'Selesaikan Pesanan'
        : order.status === 'selesai'
          ? 'Pesanan Selesai'
          : 'Pesanan Dibatalkan'

  const actionNote =
    order.status === 'pending'
      ? "Status pesanan berubah menjadi 'Diproses'."
      : order.status === 'diproses'
        ? "Status pesanan berubah menjadi 'Selesai' dan pemasukan otomatis dibuat."
        : order.status === 'selesai'
          ? 'Pesanan selesai diproses.'
          : 'Pesanan dibatalkan dan stok sudah dikembalikan.'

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
          <button
            type="button"
            onClick={() => navigate(`/staff/pesanan/${order.id}`)}
            aria-label="Kembali ke detail pesanan"
            className="flex size-11 items-center justify-center rounded-xl border border-line bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-primary/30 hover:text-primary"
          >
            <ArrowLeft className="size-5" />
          </button>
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
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${badge.className}`}
            >
              <StatusIcon className="size-3.5" />
              {badge.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-[#ecfdf5] px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="size-3.5" />
              {order.paymentMethod || 'Pembayaran'} - {order.paymentStatus}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1fb] px-3 py-1.5 text-[11px] font-semibold text-[#5b6bbf]">
              <Clock3 className="size-3.5" />
              Masuk {minutesSince(order.createdAt)} menit lalu
            </span>
          </div>

          <p className="mt-3 max-w-[560px] text-[12.5px] leading-relaxed text-slate-500">
            Verifikasi ketersediaan bahan, stasiun penyajian, lalu ubah status pesanan sesuai
            progres aktual.
          </p>
        </div>
      </header>

      {readOnly && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11.5px] text-amber-900">
          <AlertTriangle className="size-4 shrink-0" />
          Toko sedang tidak aktif. Aksi proses dan pembatalan dinonaktifkan.
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#e6f7f4] text-primary">
                <UserRound className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">
                  Informasi Antrean & Pelanggan
                </h2>
                <p className="mt-1 text-[11.5px] text-slate-500">
                  {serviceLabel(order)} - {order.fulfillment}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] px-3 py-1.5 text-[10.5px] font-bold text-[#2563eb]">
                <MapPin className="size-3.5" />
                {order.address || 'Ambil di toko'}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Nama Pelanggan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {order.customerName}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                  <Phone className="size-3" />
                  {order.customerPhone}
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Waktu Pemesanan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {formatTimeWib(order.createdAt)} WIB
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formatDateWib(order.createdAt)}
                </p>
              </div>
              <div className="rounded-xl border border-line/70 bg-[#f8fafc] p-3.5">
                <p className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Metode Pengambilan
                </p>
                <p className="mt-1.5 text-[14px] font-bold leading-snug text-ink">
                  {serviceLabel(order)}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="size-3" />
                  Terverifikasi kasir
                </p>
              </div>
            </div>

            {order.note && (
              <div className="mt-4 flex gap-3 rounded-xl border border-[#fde9b8] bg-[#fffbeb] p-4">
                <Info className="mt-0.5 size-4 shrink-0 text-[#d9a441]" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#b45309]">
                    Catatan Khusus Pelanggan
                  </p>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-700">
                    {order.note}
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
            <div className="flex flex-wrap items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f7f4] text-primary">
                <Package className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">
                  Verifikasi Item Pesanan
                </h2>
                <p className="mt-1 max-w-[420px] text-[11.5px] leading-relaxed text-slate-500">
                  Pastikan seluruh item tersedia sebelum pesanan diproses.
                </p>
              </div>
              <span className="inline-flex items-center rounded-lg bg-[#d9f4ef] px-3 py-1.5 text-[10.5px] font-bold text-primary">
                Total {order.items.length} Menu ({totalPortions} Porsi)
              </span>
            </div>

            <div className="mt-5 divide-y divide-line">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="relative shrink-0">
                    <span className="flex size-14 items-center justify-center rounded-xl bg-[#f5e7d7] text-[#9a6a3f]">
                      <Package className="size-6" />
                    </span>
                    <span className="absolute -left-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-md border border-line bg-white px-1 text-[10px] font-extrabold text-ink shadow-sm">
                      {item.qty}x
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold leading-snug text-ink">{item.name}</p>
                        <p className="mt-0.5 text-[10.5px] text-slate-500">
                          @{formatRupiah(item.unitPrice)} per item
                        </p>
                        {item.note && (
                          <p className="mt-1 text-[10.5px] italic text-slate-500">{item.note}</p>
                        )}
                      </div>
                      <p className="text-[14px] font-extrabold text-ink">
                        {formatRupiah(item.subtotal)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft/60 text-primary">
                <ReceiptText className="size-4" />
              </span>
              <h2 className="min-w-0 flex-1 text-[16px] font-extrabold leading-snug tracking-tight text-ink">
                Ringkasan Eksekusi
              </h2>
              <span className="max-w-[108px] shrink-0 break-all rounded-lg bg-[#eef4ff] px-2 py-1.5 text-[10px] font-bold leading-snug text-[#2563eb]">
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
                <dd className="text-right font-bold text-ink">{formatTimeWib(order.createdAt)} WIB</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-500">Staf Pemroses</dt>
                <dd className="min-w-0 truncate text-right font-bold text-ink">
                  {session.name}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="shrink-0 text-slate-500">Metode Bayar</dt>
                <dd className="flex items-center gap-1 text-right font-bold text-ink">
                  <CreditCard className="size-3" />
                  {order.paymentMethod || '-'}
                </dd>
              </div>
            </dl>

            <div className="mt-4 space-y-2 border-t border-line pt-4 text-[11.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-slate-500">Subtotal Transaksi</p>
                <p className="font-bold text-ink">{formatRupiah(order.total)}</p>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-slate-500">Status Pembayaran</p>
                <p className="font-semibold capitalize text-emerald-600">{order.paymentStatus}</p>
              </div>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <p className="text-[12.5px] font-bold text-ink">Total Tagihan</p>
              <p className="text-[24px] font-extrabold leading-none tracking-tight text-primary">
                {formatRupiah(order.total)}
              </p>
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
              Status pesanan akan langsung diperbarui pada daftar dan dashboard setelah aksi
              berhasil.
            </p>

            {order.status === 'selesai' && (
              <div className="mt-3 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[10.5px] leading-relaxed text-emerald-800">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                Pesanan selesai diproses.
              </div>
            )}

            {order.status === 'dibatalkan' && (
              <div className="mt-3 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[10.5px] leading-relaxed text-red-800">
                <XCircle className="mt-0.5 size-4 shrink-0 text-red-500" />
                Pesanan dibatalkan. Stok sudah dikembalikan.
              </div>
            )}

            <button
              type="button"
              onClick={() => void primaryAction()}
              disabled={!isActionable || readOnly || busy}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              {order.status === 'selesai' ? (
                <CheckCircle2 className="size-4" />
              ) : order.status === 'dibatalkan' ? (
                <XCircle className="size-4" />
              ) : order.status === 'pending' ? (
                <Play className="size-4" />
              ) : (
                <Check className="size-4" />
              )}
              {busy ? 'Menyimpan...' : primaryLabel}
            </button>
            <p className="mt-2 text-center text-[9.5px] leading-relaxed text-slate-400">
              {actionNote}
            </p>

            <button
              type="button"
              disabled={!isActionable || readOnly}
              onClick={() => setCancelOpen(true)}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#fecaca] bg-white px-4 text-[11.5px] font-semibold text-[#dc2626] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <XCircle className="size-3.5" />
              Batalkan Pesanan Ini
            </button>
          </section>
        </aside>
      </div>

      {isActionable && (
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
          <button
            type="button"
            disabled={readOnly || busy}
            onClick={() => void primaryAction()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4a45] text-[12.5px] font-bold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            <Play className="size-4" />
            {busy ? 'Menyimpan...' : primaryLabel}
          </button>
        </div>
      )}

      {cancelOpen && (
        <StaffCancelOrderModal
          order={{
            code: order.code,
            customer: order.customerName,
            serviceType: serviceLabel(order),
            spot: order.address || order.fulfillment,
            paymentMethod: order.paymentMethod,
            total: order.total,
            items: order.items.map((item) => ({ qty: item.qty, name: item.name })),
          }}
          staffName={session.name}
          staffCode={session.staffRole}
          onClose={() => setCancelOpen(false)}
          onConfirm={(reason) => void confirmCancel(reason)}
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
