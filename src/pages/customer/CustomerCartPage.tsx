import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Info,
  Layers,
  Loader2,
  Minus,
  PackageX,
  Plus,
  Receipt,
  ShoppingCart,
  Store,
  TriangleAlert,
  Trash2,
  X,
} from 'lucide-react'
import { publicShopsApi } from '../../lib/api/services'
import type { PublicShopDetail, PublicShopProduct } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import {
  CART_CHANGE_EVENT,
  clearShopCart,
  getCartItemCount,
  readCart,
  removeCartItem,
  setCartItemQuantity,
  type CartItem,
  type CartShopGroup,
} from '../../lib/cart'
import { computeProductPricing } from '../../lib/pricing'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'
const MAX_QTY = 99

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

type ValidatedItem = {
  item: CartItem
  product: PublicShopProduct | null
  valid: boolean
  currentPrice: number
  originalPrice: number
  stockUnit: string
  maxStock: number
  orderableQty: number
  priceChanged: boolean
  stockChanged: boolean
  lowStock: boolean
  outOfStock: boolean
  subtotal: number
  warning: string | null
}

type ValidatedGroup = {
  shopSlug: string
  shopName: string
  shop: PublicShopDetail | null
  shopValid: boolean
  loading: boolean
  error: boolean
  items: ValidatedItem[]
  shopTotal: number
}

const noop = () => {}

const DUMMY_GROUPS: ValidatedGroup[] = [
  {
    shopSlug: 'kopi-nusantara',
    shopName: 'Kopi Nusantara',
    shop: { id: 'dummy-kopi', name: 'Kopi Nusantara', slug: 'kopi-nusantara', description: null, address: 'Jl. Melati No. 14, Bandung', products: [] },
    shopValid: true,
    loading: false,
    error: false,
    shopTotal: 53000,
    items: [
      {
        item: { productId: 'kopi-susu-250', name: 'Kopi Susu Gula Aren 250ml', price: 18000, quantity: 2, stockUnit: 'botol', stock: 12, imageUrl: null },
        product: null, valid: true, currentPrice: 18000, originalPrice: 18000, stockUnit: 'botol', maxStock: 12, orderableQty: 2,
        priceChanged: false, stockChanged: false, lowStock: false, outOfStock: false, subtotal: 36000, warning: null,
      },
      {
        item: { productId: 'roti-sisir', name: 'Roti Sisir Mentega', price: 17000, quantity: 1, stockUnit: 'kotak', stock: 9, imageUrl: null },
        product: null, valid: true, currentPrice: 17000, originalPrice: 20000, stockUnit: 'kotak', maxStock: 9, orderableQty: 1,
        priceChanged: true, stockChanged: false, lowStock: false, outOfStock: false, subtotal: 17000,
        warning: 'Harga produk diperbarui oleh toko dari Rp20.000 menjadi Rp17.000.',
      },
    ],
  },
  {
    shopSlug: 'dapur-sari',
    shopName: 'Dapur Sari',
    shop: { id: 'dummy-dapur', name: 'Dapur Sari', slug: 'dapur-sari', description: null, address: 'Jl. Anggrek No. 8, Bandung', products: [] },
    shopValid: true,
    loading: false,
    error: false,
    shopTotal: 35000,
    items: [
      {
        item: { productId: 'kue-tradisional', name: 'Paket Kue Tradisional 10 pcs', price: 35000, quantity: 1, stockUnit: 'kotak', stock: 2, imageUrl: null },
        product: null, valid: true, currentPrice: 35000, originalPrice: 35000, stockUnit: 'kotak', maxStock: 2, orderableQty: 1,
        priceChanged: false, stockChanged: false, lowStock: true, outOfStock: false, subtotal: 35000, warning: 'Stok menipis: 2 kotak.',
      },
      {
        item: { productId: 'klepon-gula', name: 'Klepon Gula Merah', price: 15000, quantity: 1, stockUnit: 'pcs', stock: 0, imageUrl: null },
        product: null, valid: true, currentPrice: 15000, originalPrice: 15000, stockUnit: 'pcs', maxStock: 0, orderableQty: 0,
        priceChanged: false, stockChanged: false, lowStock: false, outOfStock: true, subtotal: 0, warning: 'Stok habis. Item ini tidak ikut dihitung.',
      },
    ],
  },
]

type ConfirmState =
  | { kind: 'item'; shopSlug: string; productId: string; name: string }
  | { kind: 'shop'; shopSlug: string; shopName: string }
  | null

export default function CustomerCartPage() {
  const navigate = useNavigate()
  const [groups, setGroups] = useState<CartShopGroup[]>(() => readCart())
  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [confirm, setConfirm] = useState<ConfirmState>(null)

  function reloadCart() {
    setGroups(readCart())
    setCartCount(getCartItemCount())
  }

  useEffect(() => {
    const sync = () => reloadCart()
    sync()
    window.addEventListener(CART_CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    window.addEventListener('focus', sync)
    return () => {
      window.removeEventListener(CART_CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
      window.removeEventListener('focus', sync)
    }
  }, [])

  const session = getCustomerSession()

  const shopQueries = useQueries({
    queries: groups.map((group) => ({
      queryKey: ['public-shop', group.shopSlug],
      queryFn: () => publicShopsApi.detail(group.shopSlug),
      staleTime: 0,
      retry: 1,
    })),
  })

  const validatedGroups: ValidatedGroup[] = useMemo(() => {
    return groups.map((group, index) => {
      const query = shopQueries[index]
      const shop = (query?.data as PublicShopDetail | undefined) ?? null
      const loading = Boolean(query?.isPending || query?.isFetching)
      const error = Boolean(query?.isError)
      const shopValid = Boolean(shop) && !error

      const items: ValidatedItem[] = group.items.map((item) => {
        const product = shop?.products?.find((p) => p.id === item.productId) ?? null
        const valid = shopValid && Boolean(product)
        const stockUnit = product?.stockUnit ?? item.stockUnit ?? 'pcs'

        let currentPrice = item.price
        let originalPrice = item.price
        if (product) {
          const pricing = computeProductPricing(product)
          currentPrice = pricing.discountedPrice
          originalPrice = pricing.originalPrice
        }

        const maxStock = product ? Math.max(0, product.stock) : 0
        const orderableQty = valid ? Math.max(0, Math.min(item.quantity, maxStock, MAX_QTY)) : 0
        const priceChanged = valid && currentPrice !== item.price
        const stockChanged = valid && maxStock !== (item.stock ?? maxStock)
        const outOfStock = !valid || maxStock <= 0
        const lowStock = valid && maxStock > 0 && maxStock <= (product?.minStock ?? 5)
        const quantityExceedsStock = valid && item.quantity > maxStock
        const canFulfill = valid && item.quantity >= 1 && item.quantity <= maxStock
        const subtotal = canFulfill ? item.quantity * currentPrice : 0

        let warning: string | null = null
        if (!valid) {
          warning = shopValid ? 'Produk tidak dijual lagi. Item ini tidak ikut dihitung.' : 'Toko tidak aktif / tidak ditemukan. Item ini tidak ikut dihitung.'
        } else if (outOfStock) {
          warning = 'Stok habis. Item ini tidak ikut dihitung.'
        } else if (quantityExceedsStock) {
          warning = `Stok hanya tersisa ${maxStock} ${stockUnit}. Kurangi jumlah untuk memesan.`
        } else if (priceChanged) {
          warning = `Harga produk diperbarui oleh toko dari ${formatRupiah(item.price)} menjadi ${formatRupiah(currentPrice)}.`
        } else if (stockChanged) {
          warning = `Stok diperbarui. Sekarang tersedia ${maxStock} ${stockUnit}.`
        } else if (lowStock) {
          warning = `Stok menipis: ${maxStock} ${stockUnit}.`
        }

        return {
          item,
          product,
          valid,
          currentPrice,
          originalPrice,
          stockUnit,
          maxStock,
          orderableQty,
          priceChanged,
          stockChanged,
          lowStock,
          outOfStock,
          subtotal,
          warning,
        }
      })

      const shopTotal = items.reduce((sum, it) => sum + it.subtotal, 0)

      return {
        shopSlug: group.shopSlug,
        shopName: shop?.name ?? group.shopName,
        shop,
        shopValid,
        loading,
        error,
        items,
        shopTotal,
      }
    })
  }, [groups, shopQueries])

  const orderableGroups = useMemo(() => {
    return validatedGroups.filter((g) => g.items.some((it) => it.subtotal > 0))
  }, [validatedGroups])

  const summaryShopCount = orderableGroups.length
  const summaryItemCount = orderableGroups.reduce(
    (sum, g) => sum + g.items.reduce((s, it) => s + (it.subtotal > 0 ? it.item.quantity : 0), 0),
    0,
  )
  const grandTotal = orderableGroups.reduce((sum, g) => sum + g.shopTotal, 0)

  const isEmpty = groups.length === 0 || groups.every((g) => g.items.length === 0)
  const anyLoading = shopQueries.some((q) => q.isPending || q.isFetching)

  const displayShopCount = isEmpty ? DUMMY_GROUPS.length : summaryShopCount
  const displayItemCount = isEmpty
    ? DUMMY_GROUPS.reduce((sum, g) => sum + g.items.filter((it) => it.subtotal > 0).reduce((s, it) => s + it.item.quantity, 0), 0)
    : summaryItemCount
  const displayTotal = isEmpty ? DUMMY_GROUPS.reduce((sum, g) => sum + g.shopTotal, 0) : grandTotal

  function handleQty(shopSlug: string, productId: string, quantity: number) {
    setCartItemQuantity(shopSlug, productId, quantity)
    reloadCart()
  }

  function handleCheckout(shopSlug: string) {
    const target = `/pelanggan/checkout/${shopSlug}`
    if (!session) {
      navigate(`/masuk?next=${encodeURIComponent(target)}`)
      return
    }
    navigate(target)
  }

  function runConfirm() {
    if (!confirm) return
    if (confirm.kind === 'item') removeCartItem(confirm.shopSlug, confirm.productId)
    else clearShopCart(confirm.shopSlug)
    setConfirm(null)
    reloadCart()
  }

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
          <nav aria-label="Navigasi utama" className="flex items-center gap-2">
            <Link
              to="/keranjang"
              aria-current="page"
              aria-label={`Keranjang saat ini, ${cartCount} item`}
              className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white">
                {isEmpty ? displayItemCount : cartCount > 99 ? '99+' : cartCount}
              </span>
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
              <pattern id="cart-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cart-dot-grid)" />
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
                <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-600">
                  <Link to="/" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Beranda</Link>
                  <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  <span className="font-semibold text-ink" aria-current="page">Keranjang</span>
                </nav>
                <h1 className="text-balance text-2xl font-bold text-ink">Keranjang Belanja</h1>
                <p className="text-pretty text-sm text-slate-600">
                  Produk dikelompokkan per toko. Setiap toko diproses menjadi pesanan terpisah saat checkout.
                </p>
              </div>
              <Link to="/" className={`${secondaryBtn} shrink-0 self-start sm:self-auto`}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Lanjut belanja
              </Link>
            </div>

            <div aria-label="Tahapan pemesanan" className="inline-flex flex-wrap items-center gap-2 self-start rounded-2xl border border-line bg-slate-100/90 p-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">
                <ShoppingCart className="size-3.5" aria-hidden="true" /> Tinjau keranjang
              </span>
              <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" /> Checkout per toko
              </span>
              <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                <Store className="size-3.5 text-primary" aria-hidden="true" /> Bayar langsung ke toko
              </span>
            </div>
          </div>

          {(
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="flex flex-col gap-6 lg:col-span-8">
                {(isEmpty ? DUMMY_GROUPS : validatedGroups).map((group) => (
                  <CartGroup key={group.shopSlug} group={group} onQty={isEmpty ? noop : handleQty} onRemove={isEmpty ? noop : (sp, pid, name) => setConfirm({ kind: 'item', shopSlug: sp, productId: pid, name })} onClearShop={isEmpty ? noop : (sp, sn) => setConfirm({ kind: 'shop', shopSlug: sp, shopName: sn })} onCheckout={handleCheckout} />
                ))}
              </div>

              <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
                <div className="relative">
                  <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2 translate-y-2 rounded-2xl border border-primary/15 bg-primary-soft/65 sm:block" />
                  <section aria-labelledby="summary-heading" className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                    <div className="flex items-center gap-2 border-b border-line bg-primary-soft/40 px-6 py-4">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-primary">
                        <Receipt className="size-5" aria-hidden="true" />
                      </span>
                      <h2 id="summary-heading" className="text-lg font-semibold text-ink">Ringkasan Keranjang</h2>
                    </div>
                    <div className="flex flex-col gap-4 p-6">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm text-muted">Jumlah toko aktif</span>
                          <span className="text-sm font-semibold tabular-nums text-ink">{displayShopCount} toko</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm text-muted">Total item siap dipesan</span>
                          <span className="text-sm font-semibold tabular-nums text-ink">{displayItemCount} item</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                          <span className="text-sm font-semibold text-ink">Estimasi total seluruh toko</span>
                          <span className="text-lg font-bold tabular-nums text-primary">{formatRupiah(displayTotal)}</span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-xl border border-line bg-slate-50 p-3">
                        <Layers className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-semibold text-ink">Satu pesanan satu toko</span>
                          <p className="text-xs text-slate-600">Klik tombol Checkout pada masing-masing kartu toko. Anda akan diminta masuk jika belum login.</p>
                        </div>
                      </div>

                      {anyLoading && (
                        <p className="flex items-center justify-center gap-2 text-xs text-muted">
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Memeriksa stok & harga terbaru...
                        </p>
                      )}
                    </div>
                  </section>
                </div>

                <aside className="flex items-start gap-3 rounded-2xl border border-line bg-primary-soft p-4">
                  <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <h2 className="text-sm font-semibold text-ink">Pembayaran di luar sistem</h2>
                    <p className="text-xs text-slate-600">Bayar langsung ke toko; Ratis tidak memproses pembayaran. Harga dan stok divalidasi ulang oleh server saat checkout. Total akhir dihitung ulang oleh server.</p>
                  </div>
                </aside>
              </aside>
            </div>
          )}
        </div>
      </main>

      <CustomerFooter />

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc" onClick={() => setConfirm(null)}>
          <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <TriangleAlert className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 id="confirm-title" className="text-lg font-semibold text-ink">
                  {confirm.kind === 'item' ? 'Hapus produk dari keranjang?' : `Kosongkan keranjang ${confirm.shopName}?`}
                </h2>
                <p id="confirm-desc" className="text-sm text-slate-600">
                  {confirm.kind === 'item'
                    ? `${confirm.name} akan dihapus dari daftar belanja toko ini.`
                    : `Semua produk dari ${confirm.shopName} akan dihapus dari keranjang Anda.`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={() => setConfirm(null)} className={secondaryBtn}>Batal</button>
              <button type="button" onClick={runConfirm} className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
                {confirm.kind === 'item' ? 'Hapus' : 'Kosongkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CartGroup({ group, onQty, onRemove, onClearShop, onCheckout }: {
  group: ValidatedGroup
  onQty: (shopSlug: string, productId: string, quantity: number) => void
  onRemove: (shopSlug: string, productId: string, name: string) => void
  onClearShop: (shopSlug: string, shopName: string) => void
  onCheckout: (shopSlug: string) => void
}) {
  const shopLink = `/toko/${group.shopSlug}`
  const canCheckout = group.items.some((it) => it.subtotal > 0)
  return (
    <section aria-labelledby={`shop-heading-${group.shopSlug}`} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-3 border-b border-line bg-slate-50 px-6 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link id={`shop-heading-${group.shopSlug}`} to={shopLink} className="text-lg font-semibold text-ink hover:text-primary">{group.shopName}</Link>
              {group.shopValid && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
                  <CheckCircle2 className="size-3" aria-hidden="true" /> Aktif
                </span>
              )}
            </div>
            {group.shop?.address && <span className="text-xs text-slate-600">{group.shop.address}</span>}
          </div>
        </div>
        <button type="button" onClick={() => onClearShop(group.shopSlug, group.shopName)} className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 self-start rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 sm:self-auto">
          <Trash2 className="size-4" aria-hidden="true" /> Kosongkan toko ini
        </button>
      </div>

      <div className="divide-y divide-line">
        {group.items.map((it) => (
          <CartItemRow key={it.item.productId} shopSlug={group.shopSlug} shopSlugLink={shopLink} v={it} onQty={onQty} onRemove={onRemove} />
        ))}
      </div>

      <div className="flex flex-col justify-between gap-3 border-t border-line bg-slate-50 px-6 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span className="text-sm text-slate-600">Total toko:</span>
            <span className="text-lg font-bold tabular-nums text-ink">{formatRupiah(group.shopTotal)}</span>
          </div>
          <span className="text-xs text-slate-600">
            {canCheckout ? 'Total akhir dihitung ulang oleh server saat checkout.' : 'Item stok habis / tidak tersedia dikecualikan dari pesanan.'}
          </span>
        </div>
        <button type="button" onClick={() => onCheckout(group.shopSlug)} disabled={!canCheckout} className={`${primaryBtn} shrink-0`}>
          Checkout {group.shopName} <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}

function CartItemRow({ shopSlug, shopSlugLink, v, onQty, onRemove }: {
  shopSlug: string
  shopSlugLink: string
  v: ValidatedItem
  onQty: (shopSlug: string, productId: string, quantity: number) => void
  onRemove: (shopSlug: string, productId: string, name: string) => void
}) {
  const { item, product, valid, currentPrice, originalPrice, stockUnit, maxStock, outOfStock } = v
  const maxQty = Math.max(1, Math.min(MAX_QTY, maxStock || 1))
  const productLink = `${shopSlugLink}/produk/${item.productId}`
  const image = resolveImageUrl(product?.imageUrl ?? item.imageUrl ?? null, PLACEHOLDER_PRODUCT)
  const canOrder = valid && !outOfStock

  return (
    <article className={`flex flex-col gap-3 px-6 py-4 ${!valid || outOfStock ? 'bg-slate-50/60' : ''}`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Link to={productLink} className="shrink-0 overflow-hidden rounded-lg border border-line">
            <img src={image} alt={item.name} onError={(e) => onImageError(e, PLACEHOLDER_PRODUCT)} className={`size-20 object-cover ${!valid || outOfStock ? 'opacity-75 grayscale' : ''}`} />
          </Link>
          <div className="flex flex-col gap-1">
            {valid ? (
              <Link to={productLink} className="text-sm font-semibold text-ink hover:text-primary">{product?.name ?? item.name}</Link>
            ) : (
              <span className="text-sm font-semibold text-ink">{item.name}</span>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold tabular-nums text-primary">{formatRupiah(currentPrice)}</span>
              {v.priceChanged && <span className="text-xs tabular-nums text-muted line-through">{formatRupiah(item.price)}</span>}
              {originalPrice > currentPrice && <span className="text-xs tabular-nums text-muted line-through">{formatRupiah(originalPrice)}</span>}
              {canOrder ? (
                <span className="text-xs text-muted tabular-nums">Stok tersedia: {maxStock} {stockUnit}</span>
              ) : outOfStock ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                  <X className="size-3" aria-hidden="true" /> Stok habis
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  <PackageX className="size-3" aria-hidden="true" /> Tidak dijual
                </span>
              )}
              {v.lowStock && canOrder && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  <TriangleAlert className="size-3" aria-hidden="true" /> Stok menipis
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-line bg-white">
            <button type="button" aria-label={`Kurangi jumlah ${item.name}`} onClick={() => onQty(shopSlug, item.productId, item.quantity - 1)} disabled={!canOrder || item.quantity <= 1} className={qtyBtn}>
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <span className="min-w-[40px] text-center text-sm font-semibold tabular-nums text-ink" aria-live="polite">{item.quantity}</span>
            <button type="button" aria-label={`Tambah jumlah ${item.name}`} onClick={() => onQty(shopSlug, item.productId, Math.min(maxQty, item.quantity + 1))} disabled={!canOrder || item.quantity >= maxQty} className={qtyBtn}>
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>

          {canOrder ? (
            <div className="flex min-w-[96px] flex-col items-end">
              <span className="text-xs text-muted">Subtotal</span>
              <span className="text-sm font-semibold tabular-nums text-ink">{formatRupiah(v.subtotal)}</span>
            </div>
          ) : (
            <span className="text-xs font-semibold text-red-700">Tidak ikut dihitung</span>
          )}

          <button type="button" aria-label={`Hapus ${item.name} dari keranjang`} onClick={() => onRemove(shopSlug, item.productId, item.name)} className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {v.warning && (
        <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${!valid || outOfStock ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
          <Info className="size-4 shrink-0" aria-hidden="true" />
          <span className="tabular-nums">{v.warning}</span>
        </div>
      )}
    </article>
  )
}

const qtyBtn =
  'inline-flex size-[44px] items-center justify-center text-ink transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

