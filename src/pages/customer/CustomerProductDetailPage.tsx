import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  Box,
  ChevronRight,
  CheckCircle2,
  Info,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShoppingCart,
  Store,
  TriangleAlert,
} from 'lucide-react'
import { publicShopsApi } from '../../lib/api/services'
import type { PublicShopProduct } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import { addToCart, CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import { computeProductPricing } from '../../lib/pricing'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'
const MAX_QTY = 99
const PRODUCT_GALLERY_FALLBACKS = ['/product-1.svg', '/product-2.svg', '/product-3.svg', '/product-4.svg']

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

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

type Pricing = ReturnType<typeof computeProductPricing>

function computePricing(product: PublicShopProduct): Pricing {
  return computeProductPricing(product)
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
      <path d="M12.05 2C6.5 2 2 6.5 2 12.05c0 1.76.46 3.45 1.32 4.95L2 22l5.13-1.35A10.06 10.06 0 0012.05 22C17.55 22 22 17.5 22 12.05S17.55 2 12.05 2zm0 18.15c-1.66 0-3.2-.46-4.53-1.25l-.32-.19-3.03.8.81-2.95-.21-.34A8.06 8.06 0 013.9 12.05c0-4.5 3.65-8.15 8.15-8.15 4.5 0 8.15 3.65 8.15 8.15 0 4.5-3.65 8.15-8.15 8.15z" />
    </svg>
  )
}

type StockInfo = { label: string; tone: 'ok' | 'low' | 'out' }

function stockInfo(stock: number, minStock: number | null | undefined, unit: string): StockInfo {
  if (stock <= 0) return { label: 'Stok habis', tone: 'out' }
  const threshold = typeof minStock === 'number' ? minStock : 5
  if (stock <= threshold) return { label: `Stok menipis · ${stock} ${unit}`, tone: 'low' }
  return { label: `Stok tersedia: ${stock} ${unit}`, tone: 'ok' }
}

function StockBadge({ info }: { info: StockInfo }) {
  const cls =
    info.tone === 'out'
      ? 'bg-red-100 text-red-800'
      : info.tone === 'low'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-green-100 text-green-800'
  const Icon = info.tone === 'out' ? TriangleAlert : info.tone === 'low' ? TriangleAlert : Box
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${cls}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {info.label}
    </span>
  )
}

export default function CustomerProductDetailPage() {
  const { slug = '', id = '' } = useParams()
  const navigate = useNavigate()

  const [qty, setQty] = useState(1)
  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [toast, setToast] = useState<string | null>(null)
  const [prevId, setPrevId] = useState(id)
  const [activeImage, setActiveImage] = useState(0)

  if (prevId !== id) {
    setPrevId(id)
    setQty(1)
    setActiveImage(0)
  }

  const shopQuery = useQuery({
    queryKey: ['public-shop', slug],
    queryFn: () => publicShopsApi.detail(slug),
    enabled: Boolean(slug),
  })

  const shop = shopQuery.data ?? null
  const product: PublicShopProduct | null = useMemo(() => {
    if (!shop?.products) return null
    return shop.products.find((p) => p.id === id) ?? null
  }, [shop, id])

  const session = getCustomerSession()
  const shopPhone = shop?.phone ?? '0812-3456-7890'
  const waNumber = shopPhone.replace(/\D/g, '').replace(/^0/, '62')
  const unit = product?.stockUnit ?? 'pcs'
  const stock = product?.stock ?? 0
  const maxQty = Math.max(0, Math.min(MAX_QTY, stock))
  const canOrder = Boolean(product) && stock > 0 && maxQty >= 1
  const minStock = typeof product?.minStock === 'number' ? product.minStock : null
  const info = stockInfo(stock, minStock, unit)

  const galleryImages = useMemo(() => {
    const resolvedReal = [product?.imageUrl]
      .filter((u): u is string => Boolean(u))
      .map((u) => resolveImageUrl(u, ''))
      .filter((u) => u)
    const merged = [...resolvedReal, ...PRODUCT_GALLERY_FALLBACKS]
    const unique = merged.filter((u, i) => merged.indexOf(u) === i)
    while (unique.length < 4) unique.push(PRODUCT_GALLERY_FALLBACKS[unique.length % PRODUCT_GALLERY_FALLBACKS.length])
    return unique.slice(0, 4)
  }, [product])

  const related = useMemo(() => {
    if (!shop?.products) return []
    return shop.products.filter((p) => p.id !== id).slice(0, 4)
  }, [shop, id])

  useEffect(() => {
    const sync = () => setCartCount(getCartItemCount())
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

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  function addCurrentToCart(quantity: number): boolean {
    if (!shop || !product || !canOrder) return false
    addToCart(shop.slug, shop.name, {
      productId: product.id,
      name: product.name,
      price: computePricing(product).discountedPrice,
      imageUrl: product.imageUrl ?? null,
      stockUnit: unit,
      stock,
    }, quantity)
    setCartCount(getCartItemCount())
    return true
  }

  function handleAddToCart() {
    if (addCurrentToCart(qty)) setToast(`${qty} ${product?.name ?? 'produk'} ditambahkan ke keranjang.`)
  }

  function handleOrderNow() {
    if (!shop || !product || !canOrder) return
    addCurrentToCart(qty)
    const target = `/pelanggan/checkout/${shop.slug}`
    if (!session) {
      navigate(`/masuk?next=${encodeURIComponent(target)}`)
      return
    }
    navigate(target)
  }

  function handleChat() {
    if (!shop) return
    const params = new URLSearchParams({ toko: shop.slug })
    if (product) params.set('produk', product.id)
    const target = `/pelanggan/chat?${params.toString()}`
    if (!session) {
      navigate(`/masuk?next=${encodeURIComponent(target)}`)
      return
    }
    navigate(target)
  }

  const isLoading = shopQuery.isPending || shopQuery.isFetching

  if (shopQuery.isError) {
    return (
      <PageShell>
        <StateCard
          icon={<AlertCircle className="size-8 text-muted" aria-hidden="true" />}
          title="Gagal memuat data"
          message="Periksa koneksi lalu coba lagi."
          action={
            <button type="button" onClick={() => shopQuery.refetch()} className={primaryBtn}>
              <RotateCcw className="size-4" aria-hidden="true" /> Coba lagi
            </button>
          }
        />
      </PageShell>
    )
  }

  if (!isLoading && shopQuery.data && !product) {
    return (
      <PageShell>
        <StateCard
          icon={<Package className="size-8 text-muted" aria-hidden="true" />}
          title="Produk tidak ditemukan"
          message="Produk tidak ada atau sudah tidak dijual."
          action={
            <Link to={`/toko/${slug}`} className={secondaryBtn}>
              <Store className="size-4" aria-hidden="true" /> Kembali ke toko
            </Link>
          }
        />
      </PageShell>
    )
  }

  return (
    <PageShell cartCount={cartCount}>
      <div className="mx-auto w-full max-w-7xl px-5 py-6 md:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
            <Link to="/" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Beranda</Link>
            <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
            <Link to={`/toko/${slug}`} className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {shop?.name ?? 'Toko'}
            </Link>
            <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
            <span className="font-semibold text-ink" aria-current="page">{product?.name ?? 'Produk'}</span>
          </nav>
        </div>

        {isLoading && !product ? (
          <DetailSkeleton />
        ) : (
          product && shop && (
            <>
              <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                <div className="flex flex-col gap-4 lg:col-span-5">
                  <div className="relative">
                    <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2.5 translate-y-2.5 rounded-2xl border border-primary/15 bg-primary-soft/75 sm:block" />
                    <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                      <img
                        src={galleryImages[activeImage] ?? galleryImages[0]}
                        alt={product.name}
                        onError={(event) => onImageError(event, PLACEHOLDER_PRODUCT)}
                        className="aspect-square w-full object-cover"
                      />
                    </div>
                  </div>

                  <div role="group" aria-label="Galeri foto produk" className="grid grid-cols-4 gap-2">
                    {galleryImages.map((src, index) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setActiveImage(index)}
                        aria-pressed={activeImage === index}
                        aria-label={`Lihat foto ${index + 1}`}
                        className={`overflow-hidden rounded-lg border-2 bg-white p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          activeImage === index ? 'border-primary' : 'border-line hover:border-primary'
                        }`}
                      >
                        <img
                          src={src}
                          alt=""
                          aria-hidden="true"
                          onError={(event) => onImageError(event, PLACEHOLDER_PRODUCT)}
                          className="aspect-square w-full rounded-md object-cover"
                        />
                      </button>
                    ))}
                  </div>

                  <section aria-label="Informasi toko penjual" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                          <Store className="size-5" aria-hidden="true" />
                        </span>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <h2 className="text-sm font-semibold text-ink">{shop.name}</h2>
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
                              <CheckCircle2 className="size-3" aria-hidden="true" />
                              Aktif
                            </span>
                          </div>
                          {shop.address && <span className="text-xs text-muted">{shop.address}</span>}
                        </div>
                      </div>
                      <Link to={`/toko/${shop.slug}`} className={`${secondaryBtn} shrink-0`}>Lihat toko</Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 border-t border-line pt-3">
                      <a
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Chat WhatsApp toko"
                        className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                      >
                        <WhatsAppIcon className="size-4 text-green-600" />
                        <span className="tabular-nums">{shopPhone}</span>
                      </a>
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Package className="size-4 text-primary" aria-hidden="true" />
                        <span className="tabular-nums">{shop.products.length} produk aktif</span>
                      </span>
                    </div>
                  </section>
                </div>

                <section aria-labelledby="product-title" className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-6 shadow-sm lg:col-span-7 md:p-8">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {product.category?.name && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                          {product.category.name}
                        </span>
                      )}
                      <StockBadge info={info} />
                    </div>

                    <h1 id="product-title" className="text-balance text-2xl font-bold text-ink">{product.name}</h1>

                    {(() => {
                      const pricing = computePricing(product)
                      return (
                        <div className="flex flex-wrap items-baseline gap-3">
                          <span className="text-2xl font-bold tabular-nums text-green-600">{formatRupiah(pricing.discountedPrice)}</span>
                          <span className="text-xs text-muted">/ {unit}</span>
                          {pricing.saved > 0 && (
                            <>
                              <span className="text-sm font-semibold tabular-nums text-muted line-through">{formatRupiah(pricing.originalPrice)}</span>
                              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-green-800">
                                Hemat {formatRupiah(pricing.saved)}
                              </span>
                            </>
                          )}
                        </div>
                      )
                    })()}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-line pt-4">
                    <h2 className="text-sm font-semibold text-ink">Deskripsi produk</h2>
                    <p className="max-w-prose whitespace-pre-line text-sm text-slate-600">
                      {product.description ?? 'Tidak ada deskripsi.'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-line bg-slate-50 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold text-ink">Jumlah pesanan</span>
                        <span className="text-xs text-slate-600 tabular-nums">
                          {canOrder ? `Maksimal ${maxQty} ${unit} sesuai stok saat ini` : 'Stok habis'}
                          {minStock != null ? ` · Batas menipis: ${minStock}` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="inline-flex items-center overflow-hidden rounded-lg border border-line bg-white">
                          <button
                            type="button"
                            aria-label="Kurangi jumlah"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            disabled={!canOrder || qty <= 1}
                            className="inline-flex size-[44px] items-center justify-center text-ink transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="min-w-[44px] text-center text-sm font-semibold tabular-nums text-ink" aria-live="polite">{qty}</span>
                          <button
                            type="button"
                            aria-label="Tambah jumlah"
                            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                            disabled={!canOrder || qty >= maxQty}
                            className="inline-flex size-[44px] items-center justify-center text-ink transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="flex flex-col items-end">
                          <span className="text-xs text-slate-600">Subtotal</span>
                          <span className="text-base font-semibold tabular-nums text-ink">{formatRupiah(qty * computePricing(product).discountedPrice)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {toast && (
                    <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-100 p-3">
                      <span className="flex items-center gap-2 text-sm font-semibold text-green-800">
                        <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                        {toast}
                      </span>
                      <Link to="/keranjang" className="shrink-0 text-xs font-semibold text-green-900 underline">Lihat keranjang</Link>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <button type="button" onClick={handleChat} className={`${secondaryBtn} w-full`}>
                      <MessageCircle className="size-4" aria-hidden="true" />
                      Chat
                    </button>
                    <button type="button" onClick={handleAddToCart} disabled={!canOrder} className={`${primaryBtn} w-full`}>
                      <ShoppingCart className="size-4" aria-hidden="true" />
                      Tambah ke keranjang
                    </button>
                    <button type="button" onClick={handleOrderNow} disabled={!canOrder} className={`${secondaryBtn} w-full sm:col-span-2 lg:col-span-1`}>
                      <ArrowRight className="size-4" aria-hidden="true" />
                      Pesan sekarang
                    </button>
                  </div>

                  <aside className="flex items-start gap-3 rounded-2xl border border-line bg-primary-soft p-4">
                    <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <div className="flex flex-col gap-1">
                      <h2 className="text-sm font-semibold text-ink">Pembayaran di luar sistem</h2>
                      <p className="text-xs text-slate-600">
                        Bayar langsung ke toko; Ratis tidak memproses pembayaran. Total akhir dihitung ulang oleh server saat checkout.
                      </p>
                    </div>
                  </aside>

                  <Link to={`/toko/${shop.slug}`} className="text-xs font-semibold text-primary hover:underline">Kembali ke toko</Link>
                </section>
              </div>

              {related.length > 0 && (
                <section aria-labelledby="related-heading" className="mt-10 flex flex-col gap-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Package className="size-5" aria-hidden="true" />
                      </span>
                      <div className="flex flex-col">
                        <h2 id="related-heading" className="text-lg font-semibold text-ink">Produk lain dari {shop.name}</h2>
                        <p className="text-xs text-muted">Pilihan produk yang siap dipesan bersamaan</p>
                      </div>
                    </div>
                    <Link to={`/toko/${shop.slug}`} className={`${secondaryBtn} shrink-0`}>
                      Lihat semua produk <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {related.map((relatedProduct) => (
                      <article key={relatedProduct.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-colors hover:border-primary/40">
                        <div className="relative">
                          <img
                            src={resolveImageUrl(relatedProduct.imageUrl ?? null, PLACEHOLDER_PRODUCT)}
                            alt={relatedProduct.name}
                            loading="lazy"
                            onError={(event) => onImageError(event, PLACEHOLDER_PRODUCT)}
                            className="h-40 w-full object-cover"
                          />
                          {relatedProduct.category?.name && (
                            <span className="absolute left-2 top-2 rounded-full border border-line bg-white/95 px-2 py-0.5 text-xs font-semibold text-ink">{relatedProduct.category.name}</span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                          <div className="flex flex-col gap-1">
                            <h3 className="text-sm font-semibold text-ink">{relatedProduct.name}</h3>
                            <span className="text-xs text-muted tabular-nums">
                              {relatedProduct.stock <= 0 ? 'Stok habis' : `Stok: ${relatedProduct.stock} ${relatedProduct.stockUnit ?? 'pcs'}`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                            <span className="text-sm font-bold tabular-nums text-primary">{formatRupiah(relatedProduct.price)}</span>
                            <Link
                              to={`/toko/${shop.slug}/produk/${relatedProduct.id}`}
                              className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-primary-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                            >
                              Detail
                            </Link>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )
        )}
      </div>
    </PageShell>
  )
}

const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

function PageShell({ children, cartCount }: { children: React.ReactNode; cartCount?: number }) {
  const count = cartCount ?? 0
  const session = getCustomerSession()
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
              aria-label={`Buka keranjang${count > 0 ? `, ${count} item` : ''}`}
              className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white">
                {count > 0 ? (count > 99 ? '99+' : count) : 0}
              </span>
            </Link>
            <Link
              to="/pelanggan/chat"
              aria-label="Buka chat dengan penjual"
              className="inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <MessageCircle className="size-5" aria-hidden="true" />
            </Link>
            <NotificationBell />
            {session ? (
              <CustomerProfileBox />
            ) : (
              <Link
                to="/masuk"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Masuk
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="relative flex-1 w-full overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[440px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60">
            <defs>
              <pattern id="product-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#product-dot-grid)" />
          </svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-10 size-16 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>
        <div className="relative z-10">{children}</div>
      </main>
      <CustomerFooter />
    </div>
  )
}

function StateCard({ icon, title, message, action }: { icon: React.ReactNode; title: string; message: string; action: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
        {icon}
        <div className="flex max-w-sm flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="text-xs text-muted">{message}</p>
        </div>
        {action}
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12" role="status" aria-live="polite">
      <span className="sr-only">Menyiapkan data, mohon tunggu</span>
      <div className="flex flex-col gap-4 lg:col-span-5">
        <div className="aspect-square w-full animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      </div>
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 lg:col-span-7">
        <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-slate-200" />
        <div className="h-6 w-1/4 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-24 w-full animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  )
}
