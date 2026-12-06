import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Info,
  Landmark,
  Loader2,
  MapPin,
  MessageSquare,
  Receipt,
  ShoppingCart,
  Store,
  Truck,
  User,
  Wallet,
} from 'lucide-react'
import { publicShopsApi, customerOrdersApi } from '../../lib/api/services'
import type { PublicShopProduct } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import { clearShopCart, readCart } from '../../lib/cart'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'
import { computeProductPricing } from '../../lib/pricing'

const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'
const NOTE_MAX = 300
const ADDRESS_MIN = 10
const ADDRESS_MAX = 300
const MAX_QTY = 99

type Fulfillment = 'ambil' | 'antar'
type PaymentMethod = 'Tunai' | 'Transfer Bank'

const DUMMY_GROUPS = [
  {
    shopSlug: 'kopi-nusantara',
    shopName: 'Kopi Nusantara',
    items: [
      { productId: 'kopi-susu-250', name: 'Kopi Susu Gula Aren 250ml', price: 18000, quantity: 2, stockUnit: 'botol', stock: 12, imageUrl: null },
      { productId: 'roti-sisir', name: 'Roti Sisir Mentega', price: 17000, quantity: 1, stockUnit: 'kotak', stock: 9, imageUrl: null },
    ],
  },
  {
    shopSlug: 'dapur-sari',
    shopName: 'Dapur Sari',
    items: [{ productId: 'kue-tradisional', name: 'Paket Kue Tradisional 10 pcs', price: 35000, quantity: 1, stockUnit: 'kotak', stock: 2, imageUrl: null }],
  },
]

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string; description: string; icon: typeof Banknote }> = [
  { value: 'Tunai', label: 'Tunai', description: 'Bayar tunai langsung saat mengambil atau menerima pesanan.', icon: Banknote },
  { value: 'Transfer Bank', label: 'Transfer Bank', description: 'Transfer langsung ke rekening toko sesuai kesepakatan.', icon: Landmark },
]

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

function apiOrigin(): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
  return base.replace(/\/api\/?$/, '')
}

function resolveImageUrl(url: string | null | undefined, placeholder: string): string {
  if (!url) return placeholder
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/') || url.startsWith('data:')) return url
  return `${apiOrigin()}/uploads/${url}`.replace(/([^:]\/)\/+/g, '$1')
}

function onImageError(event: React.SyntheticEvent<HTMLImageElement>, placeholder: string) {
  const img = event.currentTarget
  if (img.src.endsWith(placeholder)) return
  img.src = placeholder
}

type CheckoutItem = {
  productId: string
  name: string
  quantity: number
  unitPrice: number
  originalPrice?: number
  stockUnit: string
  imageUrl: string | null
  stock: number
  valid: boolean
  priceChanged: boolean
  stockChanged: boolean
  subtotal: number
}

export default function CustomerCheckoutPage() {
  const { shopSlug = '' } = useParams()
  const navigate = useNavigate()

  const session = getCustomerSession()
  const next = `/pelanggan/checkout/${shopSlug}`

  const [fulfillment, setFulfillment] = useState<Fulfillment>('ambil')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai')
  const [addressError, setAddressError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const shopQuery = useQuery({
    queryKey: ['public-shop', shopSlug],
    queryFn: () => publicShopsApi.detail(shopSlug),
    enabled: Boolean(shopSlug),
  })

  const shop = shopQuery.data ?? null

  const realCartGroup = useMemo(() => {
    return readCart().find((g) => g.shopSlug === shopSlug) ?? null
  }, [shopSlug])

  const usingDummy = !realCartGroup
  const cartGroup = realCartGroup ?? DUMMY_GROUPS.find((g) => g.shopSlug === shopSlug) ?? null

  const shopName = shop?.name ?? cartGroup?.shopName ?? 'Toko'
  const shopAddress = shop?.address ?? null

  const items: CheckoutItem[] = useMemo(() => {
    if (!cartGroup) return []
    const products = shop?.products ?? []
    return cartGroup.items
      .filter((i) => i.quantity >= 1)
      .map((item) => {
        const product: PublicShopProduct | undefined = products.find((p) => p.id === item.productId)
        const valid = usingDummy ? true : Boolean(shop) && Boolean(product)
        const stock = product?.stock ?? item.stock ?? 0
        const pricing = product ? computeProductPricing(product) : null
        const unitPrice = item.price || (pricing ? pricing.discountedPrice : 0)
        const originalPrice = pricing ? pricing.originalPrice : unitPrice
        const stockUnit = product?.stockUnit ?? item.stockUnit ?? 'pcs'
        const canFulfill = valid && stock > 0 && item.quantity <= stock && item.quantity <= MAX_QTY
        const subtotal = canFulfill ? item.quantity * unitPrice : 0
        return {
          productId: item.productId,
          name: product?.name ?? item.name,
          quantity: item.quantity,
          unitPrice,
          originalPrice,
          stockUnit,
          imageUrl: product?.imageUrl ?? item.imageUrl ?? null,
          stock,
          valid,
          priceChanged: valid && unitPrice !== item.price,
          stockChanged: valid && stock !== (item.stock ?? stock),
          subtotal,
        }
      })
  }, [cartGroup, shop, usingDummy])

  const orderableItems = items.filter((i) => i.subtotal > 0)
  const hasBlockedItems = items.some((i) => i.subtotal <= 0)
  const totalQty = orderableItems.reduce((s, i) => s + i.quantity, 0)
  const total = orderableItems.reduce((s, i) => s + i.subtotal, 0)

  const recipientName = session?.name ?? ''
  const recipientPhone = session?.phone ?? ''

  function validateAddress(): boolean {
    if (fulfillment === 'antar') {
      const trimmed = address.trim()
      if (trimmed.length < ADDRESS_MIN || trimmed.length > ADDRESS_MAX) {
        setAddressError(`Alamat pengantaran wajib diisi ${ADDRESS_MIN}–${ADDRESS_MAX} karakter.`)
        return false
      }
    }
    setAddressError(null)
    return true
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setFormError(null)
    if (orderableItems.length === 0) {
      setFormError('Tidak ada item yang bisa dipesan. Perbarui keranjang Anda.')
      return
    }
    if (!validateAddress()) return
    setConfirmOpen(true)
  }

  function buildOrderForConfirm(created: any, orderId: string, total: number) {
    return {
      ...(created ?? {}),
      id: created?.id ?? orderId,
      code: created?.code ?? orderId,
      status: created?.status ?? 'pending',
      createdAt: created?.createdAt ?? new Date().toISOString(),
      total,
      items: orderableItems.map((i) => ({ productId: i.productId, name: i.name, quantity: i.quantity, unitPrice: i.unitPrice, originalPrice: i.originalPrice, subtotal: i.subtotal, stockUnit: i.stockUnit })),
      shop: { ...(created?.shop ?? {}), name: created?.shop?.name ?? shopName, slug: shopSlug, address: shop?.address ?? null, phone: shop?.phone ?? null },
      shopName: created?.shop?.name ?? shopName,
      shopSlug,
      shopAddress: shop?.address ?? null,
      shopPhone: shop?.phone ?? null,
      fulfillment,
      ...(fulfillment === 'antar' ? { address: address.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      paymentMethod,
      paymentStatus: created?.paymentStatus ?? 'belum',
      customerName: session?.name ?? null,
      customerPhone: session?.phone ?? null,
    }
  }

  async function confirmOrder() {
    if (submitting) return
    setSubmitting(true)
    setFormError(null)

    const orderedTotal = orderableItems.reduce((s, i) => s + i.subtotal, 0)

    if (usingDummy) {
      const orderId = 'RTS-20261202-0041'
      clearShopCart(shopSlug)
      setConfirmOpen(false)
      const orderForConfirm = buildOrderForConfirm({ id: orderId, code: orderId, shop: { name: shopName, slug: shopSlug } }, orderId, orderedTotal)
      navigate(`/pelanggan/pesanan/${orderId}/konfirmasi`, { replace: true, state: { order: orderForConfirm, dummy: true } })
      setSubmitting(false)
      return
    }

    try {
      const result = await customerOrdersApi.create({
        shopSlug,
        items: orderableItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        fulfillment,
        ...(fulfillment === 'antar' ? { address: address.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        paymentMethod,
      })
      const created = result?.order ?? result?.data ?? result
      const orderId = created?.id ?? created?.code ?? ''
      clearShopCart(shopSlug)
      setConfirmOpen(false)
      const orderForConfirm = buildOrderForConfirm(created, orderId, orderedTotal)
      navigate(orderId ? `/pelanggan/pesanan/${orderId}/konfirmasi` : '/pelanggan/pesanan', { replace: true, state: { order: orderForConfirm } })
    } catch (error: any) {
      const status = error?.response?.status ?? error?.statusCode
      const message = error?.userMessage || error?.response?.data?.message
      let text = 'Gagal membuat pesanan. Periksa koneksi lalu coba lagi.'
      if (status === 409) text = `${message ? String(message) + ' ' : ''}Stok atau status toko berubah. Muat ulang keranjang lalu coba lagi.`
      else if (status === 400) text = message ? String(message) : 'Validasi gagal. Periksa isian Anda.'
      else if (status === 401 || status === 403) text = 'Sesi Anda berakhir atau tidak diizinkan. Silakan masuk kembali.'
      else if (message) text = String(message)
      setFormError(text)
      setConfirmOpen(false)
    } finally {
      setSubmitting(false)
    }
  }

  if (!session) {
    return <Navigate to={`/masuk?next=${encodeURIComponent(next)}`} replace />
  }

  const isLoading = shopQuery.isPending || shopQuery.isFetching

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-ink antialiased">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold text-ink">Ratis</span>
          </Link>
          <nav aria-label="Navigasi pelanggan" className="flex items-center gap-2">
            <Link to="/keranjang" aria-label="Buka keranjang" className="inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <ShoppingCart className="size-5" aria-hidden="true" />
            </Link>
            <NotificationBell />
            <CustomerProfileBox />
          </nav>
        </div>
      </header>

      <main className="relative flex-1 w-full overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[280px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60">
            <defs>
              <pattern id="checkout-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#checkout-dot-grid)" />
          </svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-14 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 size-80 rounded-full bg-primary-soft/35" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-16 left-8 hidden size-20 -rotate-12 rounded-xl border-2 border-primary/15 lg:block" />

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 px-5 py-6 md:px-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
                  <Link to="/" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Beranda</Link>
                  <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  <Link to="/keranjang" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Keranjang</Link>
                  <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  <span className="font-semibold text-ink" aria-current="page">Checkout {shopName}</span>
                </nav>
                <h1 className="text-balance text-2xl font-bold text-ink">Checkout Pesanan</h1>
                <p className="text-pretty text-sm text-slate-600">
                  Lengkapi tujuan pemesanan dan metode pembayaran langsung ke toko untuk {shopName}.
                </p>
              </div>
              <Link to="/keranjang" className={`${secondaryBtn} shrink-0 self-start sm:self-auto`}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke keranjang
              </Link>
            </div>

            <div aria-label="Tahapan pemesanan" className="inline-flex flex-wrap items-center gap-2 self-start rounded-2xl border border-line bg-slate-100/90 p-3">
              <Link to="/keranjang" className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800 hover:opacity-90">
                <CheckCircle2 className="size-3.5" aria-hidden="true" /> Tinjau keranjang
              </Link>
              <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                <ClipboardCheck className="size-3.5" aria-hidden="true" /> Checkout per toko
              </span>
              <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                <Store className="size-3.5 text-primary" aria-hidden="true" /> Bayar langsung ke toko
              </span>
            </div>
          </div>

          {formError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-100 p-3 text-sm text-red-800">
              <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form id="checkout-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <section aria-labelledby="recipient-heading" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <User className="size-5" aria-hidden="true" />
                    </span>
                    <h2 id="recipient-heading" className="text-lg font-semibold text-ink">Data Penerima</h2>
                  </div>
                  <Link to="/pelanggan/profil" className="text-xs font-semibold text-primary hover:underline">Ubah di Profil</Link>
                </div>
                <div className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3">
                    <span className="text-xs text-slate-600">Nama penerima</span>
                    <span className="text-sm font-semibold text-ink">{recipientName || '-'}</span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3">
                    <span className="text-xs text-slate-600">Nomor HP aktif</span>
                    <span className="text-sm font-semibold tabular-nums text-ink">{recipientPhone || '-'}</span>
                  </div>
                </div>
                <p className="text-xs text-muted">Data penerima diambil dari akun dan tidak bisa diubah di sini. Tidak ada `paymentStatus` yang dikirim klien.</p>
              </section>

              <section aria-labelledby="fulfillment-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <MapPin className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <h2 id="fulfillment-heading" className="text-lg font-semibold text-ink">Tujuan Pemesanan</h2>
                    <span className="text-xs text-muted">Pilih cara pengambilan atau pengantaran pesanan Anda</span>
                  </div>
                </div>

                <div role="radiogroup" aria-labelledby="fulfillment-heading" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className={`relative flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors ${fulfillment === 'ambil' ? 'border-primary bg-primary-soft/35' : 'border-line bg-white hover:bg-slate-50'}`}>
                    <input type="radio" name="fulfillment" value="ambil" checked={fulfillment === 'ambil'} onChange={() => { setFulfillment('ambil'); setAddressError(null) }} className="mt-1 size-4 text-primary" />
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink"><Store className="size-4 text-primary" aria-hidden="true" /> Ambil di tempat</span>
                      <span className="text-xs text-slate-600">Ambil langsung di {shopName}{shopAddress ? `, ${shopAddress}` : ''}.</span>
                    </div>
                  </label>
                  <label className={`relative flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors ${fulfillment === 'antar' ? 'border-primary bg-primary-soft/35' : 'border-line bg-white hover:bg-slate-50'}`}>
                    <input type="radio" name="fulfillment" value="antar" checked={fulfillment === 'antar'} onChange={() => setFulfillment('antar')} className="mt-1 size-4 text-primary" />
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink"><Truck className="size-4 text-primary" aria-hidden="true" /> Kirim ke alamat</span>
                      <span className="text-xs text-slate-600">Pesanan diantar ke alamat Anda (wajib isi alamat lengkap).</span>
                    </div>
                  </label>
                </div>

                {fulfillment === 'antar' && (
                  <div className="flex flex-col gap-1 border-t border-line pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="delivery-address" className="text-sm font-semibold text-ink">Alamat pengantaran <span className="text-red-600">*</span></label>
                      <span className="text-xs tabular-nums text-muted">{address.length}/{ADDRESS_MAX}</span>
                    </div>
                    <textarea
                      id="delivery-address"
                      name="address"
                      rows={3}
                      maxLength={ADDRESS_MAX}
                      value={address}
                      onChange={(e) => { setAddress(e.target.value); if (addressError) setAddressError(null) }}
                      placeholder="Masukkan jalan, nomor rumah, RT/RW, kelurahan, dan patokan (10–300 karakter)"
                      aria-invalid={Boolean(addressError)}
                      aria-describedby={addressError ? 'address-error' : undefined}
                      className={`w-full rounded-xl border px-3 py-2 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 ${addressError ? 'border-red-400' : 'border-line focus:border-primary'}`}
                    />
                    {addressError && <p id="address-error" className="text-xs font-semibold text-red-600">{addressError}</p>}
                  </div>
                )}
              </section>

              <section aria-labelledby="note-heading" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <MessageSquare className="size-5" aria-hidden="true" />
                    </span>
                    <h2 id="note-heading" className="text-lg font-semibold text-ink">Catatan untuk Toko <span className="text-xs font-normal text-muted">(Opsional)</span></h2>
                  </div>
                  <span className="text-xs tabular-nums text-muted">{note.length}/{NOTE_MAX}</span>
                </div>
                <textarea
                  id="order-note"
                  name="note"
                  rows={2}
                  maxLength={NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Tolong pisahkan es atau siapkan pukul 14.00 WIB"
                  className="w-full rounded-xl border border-line px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </section>

              <section aria-labelledby="payment-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Wallet className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <h2 id="payment-heading" className="text-lg font-semibold text-ink">Metode Pembayaran di Luar Sistem</h2>
                    <span className="text-xs text-muted">Pilih cara pembayaran yang akan Anda lakukan langsung ke toko</span>
                  </div>
                </div>

                <div role="radiogroup" aria-labelledby="payment-heading" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon
                    const active = paymentMethod === method.value
                    return (
                      <label key={method.value} className={`relative flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors ${active ? 'border-primary bg-primary-soft/35' : 'border-line bg-white hover:bg-slate-50'}`}>
                        <input type="radio" name="paymentMethod" value={method.value} checked={active} onChange={() => setPaymentMethod(method.value)} className="mt-1 size-4 text-primary" />
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink"><Icon className="size-4 text-primary" aria-hidden="true" /> {method.label}</span>
                          <span className="text-xs text-slate-600">{method.description}</span>
                        </div>
                      </label>
                    )
                  })}
                </div>

                <aside className="flex items-start gap-3 rounded-xl border border-line bg-primary-soft p-4">
                  <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-ink">Pembayaran di luar sistem</h3>
                    <p className="text-xs text-slate-600">Bayar langsung ke toko; Ratis tidak memproses pembayaran. Status pembayaran dicatat oleh toko setelah transaksi langsung.</p>
                  </div>
                </aside>
              </section>
            </div>

            <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
              <div className="relative">
                <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2 translate-y-2 rounded-2xl border border-primary/15 bg-primary-soft/65 sm:block" />
                <section aria-labelledby="order-summary-heading" className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-primary-soft/40 px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-primary"><Receipt className="size-5" aria-hidden="true" /></span>
                      <div className="flex flex-col">
                        <h2 id="order-summary-heading" className="text-lg font-semibold text-ink">Ringkasan Pesanan</h2>
                        <span className="text-xs text-slate-600">{shopName}</span>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800"><CheckCircle2 className="size-3" aria-hidden="true" /> Aktif</span>
                  </div>

                  <div className="flex flex-col gap-4 p-6">
                    {isLoading ? (
                      <p className="flex items-center justify-center gap-2 py-4 text-xs text-muted"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Memuat...</p>
                    ) : items.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted">Keranjang toko ini kosong. <Link to="/keranjang" className="font-semibold text-primary hover:underline">Kembali ke keranjang</Link></p>
                    ) : (
                      <div className="divide-y divide-line">
                        {items.map((it) => (
                          <div key={it.productId} className={`flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 ${it.subtotal <= 0 ? 'opacity-60' : ''}`}>
                            <div className="flex items-center gap-3">
                              <img src={resolveImageUrl(it.imageUrl, PLACEHOLDER_PRODUCT)} alt={it.name} onError={(e) => onImageError(e, PLACEHOLDER_PRODUCT)} className="size-14 shrink-0 rounded-lg border border-line object-cover" />
                              <div className="flex flex-col gap-1">
                                <span className="text-sm font-semibold text-ink">{it.name}</span>
                                <span className="text-xs text-muted tabular-nums">{it.quantity} {it.stockUnit} × {formatRupiah(it.unitPrice)}</span>
                                {it.subtotal <= 0 && <span className="text-xs font-semibold text-red-700">Tidak ikut dihitung</span>}
                                {it.priceChanged && <span className="text-xs text-amber-700">Harga diperbarui oleh toko.</span>}
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatRupiah(it.subtotal)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-2 border-t border-line pt-3">
                      <Row label={`Subtotal produk (${totalQty} item)`} value={formatRupiah(total)} />
                      <Row label="Tujuan" value={fulfillment === 'antar' ? 'Kirim ke alamat' : 'Ambil di tempat'} />
                      <Row label="Pembayaran" value={`${paymentMethod} (di luar sistem)`} />
                      <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-line pt-3">
                        <span className="text-sm font-semibold text-ink">Total pesanan</span>
                        <span className="text-2xl font-bold tabular-nums text-primary">{formatRupiah(total)}</span>
                      </div>
                      <span className="text-xs text-muted">Harga, stok, dan total divalidasi ulang oleh server dalam satu transaksi.</span>
                    </div>

                    {hasBlockedItems && <p className="rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-800">Ada item stok habis / tidak tersedia; item tersebut dikecualikan dari pesanan.</p>}

                    <button id="submit-order-btn" type="submit" disabled={submitting || orderableItems.length === 0} className={`${primaryBtn} w-full`}>
                      <CheckCircle2 className="size-4" aria-hidden="true" /> Buat pesanan
                    </button>
                  </div>
                </section>
              </div>
            </aside>
          </form>
        </div>
      </main>

      <CustomerFooter />

      <ConfirmOrderDialog
        open={confirmOpen}
        submitting={submitting}
        shopName={shopName}
        shopAddress={shopAddress}
        total={total}
        totalQty={totalQty}
        fulfillment={fulfillment}
        paymentMethod={paymentMethod}
        recipientName={recipientName}
        onClose={() => !submitting && setConfirmOpen(false)}
        onConfirm={confirmOrder}
      />
    </div>
  )
}

function ConfirmOrderDialog({ open, submitting, shopName, shopAddress, total, totalQty, fulfillment, paymentMethod, recipientName, onClose, onConfirm }: {
  open: boolean
  submitting: boolean
  shopName: string
  shopAddress: string | null
  total: number
  totalQty: number
  fulfillment: Fulfillment
  paymentMethod: PaymentMethod
  recipientName: string
  onClose: () => void
  onConfirm: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !submitting) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, submitting, onClose])

  if (!open) return null

  const checklist = [
    `Pesanan untuk ${shopName} dibuat dengan status pending`,
    fulfillment === 'antar' ? 'Pengiriman ke alamat Anda' : 'Ambil di tempat di toko',
    `Pembayaran ${paymentMethod} di luar sistem`,
    'Stok dikurangi tepat sekali; total dihitung ulang server',
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4" role="dialog" aria-modal="true" aria-labelledby="checkout-confirm-title" aria-describedby="checkout-confirm-desc" onClick={() => !submitting && onClose()}>
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-line bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70">
          <svg className="absolute inset-0 size-full text-line">
            <defs><pattern id="confirm-dot-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="currentColor" /></pattern></defs>
            <rect width="100%" height="100%" fill="url(#confirm-dot-grid)" />
          </svg>
          <span className="absolute -left-10 -top-10 size-32 rounded-full bg-primary-soft/70" />
          <span className="absolute -right-12 -top-12 size-36 rounded-full border border-primary/15" />
          <span className="absolute -bottom-12 left-1/2 size-40 -translate-x-1/2 rounded-full bg-primary-soft/50" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 p-6">
          <div aria-hidden="true" className="h-1.5 w-full -mt-6 -mx-6 mb-1 bg-gradient-to-r from-primary via-green-400 to-amber-300" />

          <div className="flex items-start gap-3">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-green-500 text-white shadow-md"><ClipboardCheck className="size-6" aria-hidden="true" /></span>
            <div className="flex flex-col gap-1">
              <h2 id="checkout-confirm-title" className="text-xl font-bold text-ink">Konfirmasi buat pesanan</h2>
              <p id="checkout-confirm-desc" className="text-sm text-slate-600">
                Pesanan untuk <span className="font-semibold text-ink">{shopName}</span> senilai <span className="font-bold text-primary">{formatRupiah(total)}</span> akan dibuat dengan status <span className="font-semibold">pending</span>. Bayar langsung ke toko di luar sistem.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-white border border-line text-primary"><Store className="size-5" aria-hidden="true" /></span>
                <div className="flex flex-col"><span className="text-sm font-semibold text-ink">{shopName}</span>{shopAddress && <span className="text-xs text-muted">{shopAddress}</span>}</div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800"><CheckCircle2 className="size-3" aria-hidden="true" /> Aktif</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <MiniStat label="Total item" value={`${totalQty} item`} />
              <MiniStat label="Total pesanan" value={formatRupiah(total)} accent />
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {checklist.map((text) => (
              <li key={text} className="flex items-start gap-2 text-xs text-slate-600">
                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary"><Check className="size-3" aria-hidden="true" /></span>
                {text}
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2 rounded-xl border border-line bg-primary-soft p-3">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-xs text-slate-600">Bayar langsung ke toko; Ratis tidak memproses pembayaran. `paymentStatus` tidak dikirim klien; toko mencatat pembayaran. Pesanan tidak bisa diedit setelah dibuat.</p>
          </div>

          <p className="text-xs text-muted">Penerima: {recipientName || '-'}</p>

          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={onClose} disabled={submitting} className={secondaryBtn}>Periksa lagi</button>
            <button type="button" onClick={onConfirm} disabled={submitting} className={primaryBtn}>
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="size-4" aria-hidden="true" />}
              {submitting ? 'Membuat pesanan...' : 'Ya, buat pesanan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniStat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-white border border-line p-2">
      <span className="text-xs text-muted">{label}</span>
      <span className={`text-sm font-bold tabular-nums ${accent ? 'text-primary' : 'text-ink'}`}>{value}</span>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-semibold text-ink">{value}</span>
    </div>
  )
}

const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
