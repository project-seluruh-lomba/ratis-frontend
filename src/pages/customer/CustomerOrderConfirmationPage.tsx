import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Banknote,
  Check,
  Landmark,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  MapPin,
  Package,
  Phone,
  QrCode,
  Store,
  User,
  ShoppingCart,
} from 'lucide-react'
import { customerOrdersApi } from '../../lib/api/services'
import { getCustomerSession } from '../../lib/customer-auth'
import { CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'

type OrderStatus = 'pending' | 'diproses' | 'selesai' | 'dibatalkan'
type PaymentMethod = 'Tunai' | 'Transfer Bank' | string
type Fulfillment = 'ambil' | 'antar' | string

type OrderItem = {
  id?: string
  name: string
  quantity: number
  unitPrice: number
  originalPrice?: number
  subtotal?: number
  stockUnit?: string
}

type ConfirmedOrder = {
  id: string
  code: string
  status: OrderStatus
  shopName: string
  shopSlug: string
  shopAddress?: string | null
  shopPhone?: string | null
  createdAt: string
  items: OrderItem[]
  total: number
  fulfillment: Fulfillment
  address?: string | null
  note?: string | null
  paymentMethod: PaymentMethod
  paymentStatus?: string | null
  customerName?: string | null
  customerPhone?: string | null
}

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

function formatWIB(iso: string): string {
  try {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return iso
    const formatted = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date)
    return `${formatted} WIB`
  } catch {
    return iso
  }
}

function statusBanner(status: OrderStatus): { label: string; text: string } {
  switch (status) {
    case 'diproses':
      return { label: 'Diproses', text: 'Pesanan Anda sedang diproses oleh toko.' }
    case 'selesai':
      return { label: 'Selesai', text: 'Pesanan Anda telah selesai.' }
    case 'dibatalkan':
      return { label: 'Dibatalkan', text: 'Pesanan ini dibatalkan.' }
    default:
      return { label: 'Pending', text: 'Menunggu toko memproses pesanan Anda.' }
  }
}

const DUMMY_ORDER: ConfirmedOrder = {
  id: 'RTS-20261202-0041',
  code: 'RTS-20261202-0041',
  status: 'pending',
  shopName: 'Kopi Nusantara',
  shopSlug: 'kopi-nusantara',
  shopAddress: 'Jl. Melati No. 14, Bandung',
  shopPhone: '0812-2000-3456',
  createdAt: '2026-12-02T12:30:00.000Z',
  items: [
    { id: 'kopi-susu-250', name: 'Kopi Susu Gula Aren 250ml', quantity: 2, unitPrice: 18000, subtotal: 36000, stockUnit: 'botol' },
    { id: 'roti-sisir', name: 'Roti Sisir Mentega', quantity: 1, unitPrice: 17000, subtotal: 17000, stockUnit: 'kotak' },
  ],
  total: 53000,
  fulfillment: 'ambil',
  address: null,
  note: 'Tolong pisahkan es, diambil pukul 19:45 WIB.',
  paymentMethod: 'Tunai',
  paymentStatus: 'belum',
  customerName: 'Siti Rahma',
  customerPhone: '0813-4567-8901',
}

function normalizeOrder(raw: any, fallbackId: string): ConfirmedOrder {
  const shop = raw?.shop ?? {}
  const itemsRaw = Array.isArray(raw?.items) ? raw.items : []
  const items: OrderItem[] = itemsRaw.map((it: any) => {
    const quantity = Number(it?.quantity ?? it?.qty ?? 1) || 1
    let unitPrice = Number(it?.unitPrice ?? it?.price ?? 0)
    let subtotal = typeof it?.subtotal === 'number' ? it.subtotal : quantity * unitPrice
    if (subtotal > 0 && quantity > 0) unitPrice = Math.round(subtotal / quantity)
    subtotal = quantity * unitPrice
    return {
      id: it?.id ?? it?.productId,
      name: it?.productName ?? it?.name ?? 'Produk',
      quantity,
      unitPrice,
      originalPrice: typeof it?.originalPrice === 'number' ? it.originalPrice : undefined,
      subtotal,
      stockUnit: it?.stockUnit ?? it?.unit ?? undefined,
    }
  })
  const total = typeof raw?.total === 'number' ? raw.total : items.reduce((s, i) => s + (i.subtotal ?? i.quantity * i.unitPrice), 0)
  return {
    id: raw?.id ?? fallbackId,
    code: raw?.code ?? raw?.orderCode ?? raw?.id ?? fallbackId,
    status: (raw?.status ?? 'pending') as OrderStatus,
    shopName: shop?.name ?? raw?.shopName ?? 'Toko',
    shopSlug: shop?.slug ?? raw?.shopSlug ?? '',
    shopAddress: shop?.address ?? raw?.shopAddress ?? null,
    shopPhone: shop?.phone ?? raw?.shopPhone ?? null,
    createdAt: raw?.createdAt ?? new Date().toISOString(),
    items,
    total,
    fulfillment: raw?.fulfillment ?? 'ambil',
    address: raw?.address ?? null,
    note: raw?.note ?? null,
    paymentMethod: raw?.paymentMethod ?? 'Tunai',
    paymentStatus: raw?.paymentStatus ?? 'belum',
    customerName: raw?.customerName ?? null,
    customerPhone: raw?.customerPhone ?? null,
  }
}

export default function CustomerOrderConfirmationPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const session = getCustomerSession()

  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const sync = () => setCartCount(getCartItemCount())
    sync()
    window.addEventListener(CART_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CART_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const passedOrder = (location.state as { order?: any } | null)?.order ?? null

  const orderQuery = useQuery({
    queryKey: ['order-confirmation', id],
    queryFn: () => customerOrdersApi.getMine(id),
    enabled: Boolean(id) && Boolean(session),
    retry: false,
  })

  const order: ConfirmedOrder = useMemo(() => {
    if (orderQuery.data) return normalizeOrder(orderQuery.data, id)
    if (passedOrder) return normalizeOrder(passedOrder, id)
    return { ...DUMMY_ORDER, id: id || DUMMY_ORDER.id, code: DUMMY_ORDER.code }
  }, [orderQuery.data, passedOrder, id])

  const isLoading = orderQuery.isPending && !passedOrder && Boolean(id)

  if (!session) {
    return <Navigate to={`/masuk?next=${encodeURIComponent(location.pathname)}`} replace />
  }

  const statusInfo = statusBanner(order.status)
  const isPending = order.status === 'pending'
  const isTunai = order.paymentMethod === 'Tunai' || order.paymentMethod === 'tunai' || order.paymentMethod === 'Cash'
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0)
  const customerName = order.customerName ?? session.name ?? '-'
  const customerPhone = order.customerPhone ?? session.phone ?? ''
  const shopHref = order.shopSlug ? `/toko/${order.shopSlug}` : '/'
  const orderHref = `/pelanggan/pesanan/${order.id}`

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(order.code)
    } catch {
      /* noop */
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-ink antialiased">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Store className="size-5" aria-hidden="true" /></span>
            <span className="text-lg font-semibold text-ink">Ratis</span>
          </Link>
          <nav aria-label="Navigasi pelanggan" className="flex items-center gap-2">
            <Link to="/keranjang" aria-label={`Buka keranjang, ${cartCount} item`} className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white">{cartCount > 99 ? '99+' : cartCount}</span>
            </Link>
            <NotificationBell />
            <CustomerProfileBox />
          </nav>
        </div>
      </header>

      <main className="relative flex-1 w-full overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60">
            <defs><pattern id="confirm-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="currentColor" /></pattern></defs>
            <rect width="100%" height="100%" fill="url(#confirm-dot-grid)" />
          </svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-14 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 size-80 rounded-full bg-primary-soft/35" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-16 left-8 hidden size-20 -rotate-12 rounded-xl border-2 border-primary/15 lg:block" />

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 px-5 py-6 md:px-8">
          <div aria-label="Tahapan pemesanan" className="inline-flex flex-wrap items-center gap-2 self-start rounded-2xl border border-line bg-slate-100/90 p-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Tinjau keranjang</span>
            <span className="text-slate-400" aria-hidden="true">›</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Checkout per toko</span>
            <span className="text-slate-400" aria-hidden="true">›</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white"><Banknote className="size-3.5" aria-hidden="true" /> {isTunai ? 'Bayar tunai ke toko' : 'Bayar langsung ke toko'}</span>
          </div>

          {isLoading ? (
            <p className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">Memuat konfirmasi pesanan...</p>
          ) : (
            <>
              <div className="relative">
                <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2 translate-y-2 rounded-2xl border border-primary/15 bg-primary-soft/70 sm:block" />
                <section aria-labelledby="confirm-heading" className="relative flex flex-col justify-between gap-6 rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-4">
                    <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700"><CheckCircle2 className="size-7" aria-hidden="true" /></span>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 id="confirm-heading" className="text-2xl font-bold text-ink">Pesanan berhasil dibuat!</h1>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800"><Clock className="size-3.5" aria-hidden="true" />{statusInfo.label}</span>
                      </div>
                      <p className="max-w-prose text-pretty text-sm text-slate-600">
                        Pesanan Anda telah diteruskan ke <Link to={shopHref} className="font-semibold text-primary hover:underline">{order.shopName}</Link> pada {formatWIB(order.createdAt)}.{' '}
                        {isTunai ? 'Tunjukkan kode pesanan saat membayar tunai di toko.' : 'Tunjukkan kode pesanan kepada toko saat melakukan pembayaran.'}
                      </p>
                      {!isPending && <p className="text-xs font-semibold text-slate-600">Status terkini: {statusInfo.text}</p>}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-line bg-slate-50 p-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-slate-600">Kode pesanan</span>
                      <span id="order-code-text" className="font-mono text-sm font-semibold tracking-wide text-ink">{order.code}</span>
                    </div>
                    <button type="button" onClick={copyCode} aria-label={`Salin kode pesanan ${order.code}`} className={secondaryBtn + ' !min-h-[44px]'}>
                      {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                      {copied ? 'Tersalin' : 'Salin kode'}
                    </button>
                  </div>
                </section>
              </div>

              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div className="flex flex-col gap-4 lg:col-span-7">
                  <section aria-labelledby="details-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2"><span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><FileText className="size-5" aria-hidden="true" /></span><h2 id="details-heading" className="text-lg font-semibold text-ink">Rincian Pesanan</h2></div>
                    <div className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2">
                      <InfoCell label="Tujuan pemesanan" icon={<Store className="size-4 text-primary" aria-hidden="true" />} value={order.fulfillment === 'antar' ? 'Kirim ke alamat' : 'Ambil di tempat'} />
                      <InfoCell label="Metode pembayaran" icon={<Banknote className="size-4 text-primary" aria-hidden="true" />} value={isTunai ? 'Tunai (di luar sistem)' : `${order.paymentMethod} (di luar sistem)`} />
                      <InfoCell label="Status pembayaran (catatan)" value={<span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"><Clock className="size-3" aria-hidden="true" />{order.paymentStatus === 'lunas' ? 'Lunas' : order.paymentStatus === 'batal' ? 'Batal' : 'Belum dibayar'}</span>} />
                      <InfoCell label="Penerima" icon={<User className="size-4 text-primary" aria-hidden="true" />} value={<span className="tabular-nums">{customerName}{customerPhone ? ` · ${customerPhone}` : ''}</span>} />
                      {order.fulfillment === 'antar' && order.address && <div className="sm:col-span-2"><InfoCell label="Alamat pengantaran" icon={<MapPin className="size-4 text-primary" aria-hidden="true" />} value={order.address} /></div>}
                    </div>
                    <div className="rounded-xl border border-line bg-slate-50 p-3">
                      <span className="text-xs text-slate-600">Catatan untuk toko</span>
                      <p className="text-sm text-ink">{order.note ?? 'Tidak ada catatan.'}</p>
                    </div>
                  </section>

                  <section aria-labelledby="items-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2"><span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Package className="size-5" aria-hidden="true" /></span><h2 id="items-heading" className="text-lg font-semibold text-ink">Daftar Item ({totalQty} item)</h2></div>
                      <span className="text-xs text-muted">{order.shopName}</span>
                    </div>
                    <div className="divide-y divide-line border-t border-line pt-3">
                      {order.items.map((it, idx) => (
                        <div key={it.id ?? idx} className={`flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0`}>
                          <div className="flex items-center gap-3">
                            <img src={PLACEHOLDER_PRODUCT} alt={it.name} className="size-16 shrink-0 rounded-lg border border-line object-cover" />
                            <div className="flex flex-col gap-1"><span className="text-sm font-semibold text-ink">{it.name}</span><span className="inline-flex flex-wrap items-baseline gap-1.5 text-xs text-muted tabular-nums">{it.quantity} {it.stockUnit ?? 'pcs'} ×{it.originalPrice != null && it.originalPrice > it.unitPrice && <span className="text-muted line-through">{formatRupiah(it.originalPrice)}</span>}<span className="text-sm font-semibold text-green-600">{formatRupiah(it.unitPrice)}</span></span></div>
                          </div>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatRupiah(it.subtotal ?? it.quantity * it.unitPrice)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
                      <span className="text-sm font-semibold text-ink">{isTunai ? 'Total yang harus dibayar tunai' : 'Total yang harus ditransfer'}</span>
                      <span className="text-2xl font-bold tabular-nums text-primary">{formatRupiah(order.total)}</span>
                    </div>
                  </section>
                </div>

                <aside className="flex flex-col gap-4 lg:col-span-5">
                  <section aria-labelledby="cash-instruction-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-primary-soft p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">{isTunai ? <Banknote className="size-5" aria-hidden="true" /> : <Landmark className="size-5" aria-hidden="true" />}</span>
                      <div className="flex flex-col gap-1">
                        <h2 id="cash-instruction-heading" className="text-lg font-semibold text-ink">{isTunai ? 'Bayar Tunai Langsung ke Toko' : 'Bayar Langsung ke Toko'}</h2>
                        <p className="text-sm text-slate-600">
                          {isTunai ? 'Bayar langsung ke toko; Ratis tidak memproses pembayaran. ' : 'Bayar langsung ke toko; Ratis tidak memproses atau memverifikasi pembayaran secara otomatis. '}
                          {isTunai ? <>Siapkan uang tunai sebesar <strong className="font-semibold tabular-nums text-ink">{formatRupiah(order.total)}</strong> saat {order.fulfillment === 'antar' ? 'menerima pesanan' : `mengambil pesanan di kasir ${order.shopName}`}.</> : <>Lakukan transfer ke rekening toko <strong className="font-semibold tabular-nums text-ink">{formatRupiah(order.total)}</strong> dan sertakan kode pesanan.</>}
                        </p>
                      </div>
                    </div>

                    {isTunai ? (
                      <div className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3">
                        <span className="text-xs font-semibold text-ink">Langkah saat di toko:</span>
                        <div className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">Tunjukkan kode pesanan <span className="font-mono text-ink">{order.code}</span> kepada staf toko.</span></div>
                        <div className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">Lakukan pembayaran tunai langsung ke toko sesuai total pesanan.</span></div>
                      </div>
                    ) : (
                      <TransferPayment order={order} />
                    )}
                  </section>

                  <section aria-labelledby="shop-contact-heading" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2"><span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Store className="size-5" aria-hidden="true" /></span><div className="flex flex-col"><h2 id="shop-contact-heading" className="text-sm font-semibold text-ink">{order.shopName}</h2><span className="text-xs text-muted">Informasi lokasi & kontak toko</span></div></div>
                      <Link to={shopHref} className="shrink-0 text-xs font-semibold text-primary hover:underline">Lihat toko</Link>
                    </div>
                    <div className="flex flex-col gap-2 border-t border-line pt-3">
                      {order.shopAddress && <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-sm text-slate-600">{order.shopAddress}</span></div>}
                      {order.shopPhone && <div className="flex items-center gap-2"><Phone className="size-4 shrink-0 text-primary" aria-hidden="true" /><a href={`tel:${order.shopPhone.replace(/\D/g, '')}`} className="text-sm font-semibold tabular-nums text-primary hover:underline">{order.shopPhone}</a></div>}
                    </div>
                  </section>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Link to={orderHref} className={primaryBtn + ' w-full'}>Lihat pesanan <ArrowRight className="size-4" aria-hidden="true" /></Link>
                    <Link to="/" className={secondaryBtn + ' w-full'}>Kembali belanja</Link>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>

      <CustomerFooter />
    </div>
  )
}

function TransferPayment({ order }: { order: ConfirmedOrder }) {
  const [copied, setCopied] = useState<string | null>(null)
  const [payTab, setPayTab] = useState<'transfer' | 'qris'>('transfer')

  const bankName = 'Bank BCA'
  const accountName = order.shopName
  const accountNumber = '2830-4591-02'
  const accountDigits = accountNumber.replace(/\D/g, '')
  const nominalDigits = String(order.total)

  async function copy(key: string, text: string) {
    try { await navigator.clipboard.writeText(text) } catch { /* noop */ }
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const totalText = formatRupiah(order.total)

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div role="tablist" aria-label="Pilih cara pembayaran langsung" className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-white p-1">
        <button type="button" role="tab" aria-selected={payTab === 'transfer'} aria-controls="panel-transfer" onClick={() => setPayTab('transfer')} className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${payTab === 'transfer' ? 'bg-primary text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>
          <Landmark className="size-4" aria-hidden="true" /> Transfer Bank
        </button>
        <button type="button" role="tab" aria-selected={payTab === 'qris'} aria-controls="panel-qris" onClick={() => setPayTab('qris')} className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${payTab === 'qris' ? 'bg-primary text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>
          <QrCode className="size-4" aria-hidden="true" /> QRIS Toko
        </button>
      </div>

      {payTab === 'transfer' ? (
        <div id="panel-transfer" role="tabpanel" className="flex flex-col gap-3 rounded-xl border border-line bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary">{bankName}</span>
            <span className="text-xs text-muted">a.n. {accountName}</span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-slate-50 p-3">
            <div className="flex flex-col">
              <span className="text-xs text-slate-600">Nomor rekening toko</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-ink">{accountNumber}</span>
            </div>
            <button type="button" onClick={() => copy('account', accountDigits)} aria-label={`Salin nomor rekening ${accountDigits}`} className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-line bg-white px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Copy className="size-4" aria-hidden="true" />{copied === 'account' ? 'Tersalin' : 'Salin'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-slate-50 p-3">
            <div className="flex flex-col">
              <span className="text-xs text-slate-600">Nominal transfer</span>
              <span className="text-base font-bold tabular-nums text-primary">{totalText}</span>
            </div>
            <button type="button" onClick={() => copy('nominal', nominalDigits)} aria-label={`Salin nominal transfer ${nominalDigits}`} className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-line bg-white px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Copy className="size-4" aria-hidden="true" />{copied === 'nominal' ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        </div>
      ) : (
        <div id="panel-qris" role="tabpanel" className="flex flex-col items-center gap-3 rounded-xl border border-line bg-slate-50 p-4 text-center">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-ink">QRIS {order.shopName}</span>
            <span className="font-mono text-xs text-muted">NMID: ID102600048192</span>
          </div>
          <div className="inline-flex items-center justify-center rounded-xl border-2 border-primary/20 bg-white p-3">
            <QrisSvg />
          </div>
          <span className="text-xs text-slate-600 tabular-nums">Scan menggunakan aplikasi bank atau dompet digital, lalu masukkan nominal <strong className="font-semibold text-ink">{totalText}</strong>.</span>
        </div>
      )}

      <div className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3">
        <span className="text-xs font-semibold text-ink">Setelah membayar:</span>
        <div className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">Kirim bukti transfer/QRIS beserta kode <span className="font-mono text-ink">{order.code}</span> ke kontak toko di bawah.</span></div>
        <div className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">Toko akan memperbarui status pesanan & status pembayaran setelah dicek.</span></div>
      </div>
    </div>
  )
}

function QrisSvg() {
  return (
    <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Kode QRIS toko" className="text-ink">
      <rect width="160" height="160" fill="#FFFFFF" />
      <rect x="12" y="12" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="24" y="24" width="16" height="16" fill="#0F766E" />
      <rect x="108" y="12" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="120" y="24" width="16" height="16" fill="#0F766E" />
      <rect x="12" y="108" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="6" />
      <rect x="24" y="120" width="16" height="16" fill="#0F766E" />
      <rect x="64" y="16" width="10" height="10" fill="currentColor" />
      <rect x="82" y="16" width="14" height="10" fill="currentColor" />
      <rect x="64" y="36" width="18" height="10" fill="#0F766E" />
      <rect x="16" y="64" width="12" height="12" fill="currentColor" />
      <rect x="36" y="64" width="16" height="12" fill="#0F766E" />
      <rect x="64" y="64" width="32" height="32" rx="4" fill="#0F766E" />
      <rect x="74" y="74" width="12" height="12" fill="#FFFFFF" />
      <rect x="106" y="64" width="14" height="14" fill="currentColor" />
      <rect x="130" y="64" width="14" height="14" fill="currentColor" />
      <rect x="16" y="84" width="24" height="12" fill="currentColor" />
      <rect x="108" y="88" width="36" height="10" fill="#0F766E" />
      <rect x="64" y="108" width="14" height="14" fill="currentColor" />
      <rect x="86" y="108" width="12" height="24" fill="currentColor" />
      <rect x="108" y="112" width="16" height="12" fill="currentColor" />
      <rect x="132" y="112" width="12" height="32" fill="#0F766E" />
      <rect x="64" y="132" width="16" height="12" fill="#0F766E" />
      <rect x="108" y="132" width="16" height="12" fill="currentColor" />
    </svg>
  )
}

function InfoCell({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3">
      <span className="text-xs text-slate-600">{label}</span>
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">{icon}{value}</span>
    </div>
  )
}

const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
const secondaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
