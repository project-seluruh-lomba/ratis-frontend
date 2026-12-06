import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogIn,
  Package,
  Percent,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  UserPlus,
} from 'lucide-react'
import { publicShopsApi } from '../../lib/api/services'
import type { PublicShop, PublicShopProduct } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import { getCartItemCount } from '../../lib/cart'
import { computeProductPricing } from '../../lib/pricing'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const PAGE_SIZE = 6
const SEARCH_DEBOUNCE_MS = 400
const PLACEHOLDER_SHOP = '/placeholder-shop.svg'
const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'

const DUMMY_SHOPS: PublicShop[] = [
  { id: 'dummy-1', name: 'Kopi Nusantara', slug: 'kopi-nusantara', description: 'Kopi susu gula aren dan biji sangrai lokal dari petani Nusantara.', photoUrl: null, productCount: 18 },
  { id: 'dummy-2', name: 'Dapur Sari', slug: 'dapur-sari', description: 'Jajanan pasar rumahan, kue basah, dan lauk siap santap harian.', photoUrl: null, productCount: 24 },
  { id: 'dummy-3', name: 'Roti Hangat', slug: 'roti-hangat', description: 'Roti susu tawar lembut dan aneka roti manis panggang segar setiap pagi.', photoUrl: null, productCount: 15 },
  { id: 'dummy-4', name: 'Batik Lestari', slug: 'batik-lestari', description: 'Kain batik tulis katun halus dan busana kerja karya pengrajin Solo.', photoUrl: null, productCount: 12 },
  { id: 'dummy-5', name: 'Jamu Sehat', slug: 'jamu-sehat', description: 'Kunyit asam, beras kencur, dan minuman rempah segar tanpa pengawet.', photoUrl: null, productCount: 9 },
  { id: 'dummy-6', name: 'Anyaman Karya', slug: 'anyaman-karya', description: 'Keranjang rotan, wadah bambu, dan perlengkapan rumah buatan pengrajin lokal.', photoUrl: null, productCount: 14 },
]

type SortKey = 'terbaru' | 'terdekat' | 'termurah'

const SORT_OPTIONS: Array<{ value: SortKey; label: string; disabled?: boolean }> = [
  { value: 'terbaru', label: 'Terbaru' },
  { value: 'terdekat', label: 'Terdekat', disabled: true },
  { value: 'termurah', label: 'Termurah', disabled: true },
]

function apiOrigin(): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
  return base.replace(/\/api\/?$/, '')
}

function resolveImageUrl(url: string | null | undefined, placeholder: string): string {
  if (!url) return placeholder
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/') || url.startsWith('data:')) return url
  return `${apiOrigin()}/uploads/${url}`.replace(/([^:]\/)\/+/g, '$1')
}

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

function onImageError(event: React.SyntheticEvent<HTMLImageElement>, placeholder: string) {
  const img = event.currentTarget
  if (img.src.endsWith(placeholder)) return
  img.src = placeholder
}

function ShopCard({ shop }: { shop: PublicShop }) {
  const photo = resolveImageUrl(shop.photoUrl, PLACEHOLDER_SHOP)
  return (
    <article className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <img
          src={photo}
          alt={`Foto toko ${shop.name}`}
          loading="lazy"
          onError={(event) => onImageError(event, PLACEHOLDER_SHOP)}
          className="size-16 shrink-0 rounded-lg border border-line bg-slate-100 object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <header className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">{shop.name}</h2>
            <span
              role="status"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800"
            >
              <CheckCircle2 className="size-3" aria-hidden="true" />
              Aktif
            </span>
          </header>
          <p className="line-clamp-2 text-xs text-muted">{shop.description ?? 'Tidak ada deskripsi.'}</p>
        </div>
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <Package className="size-4" aria-hidden="true" />
          <span className="tabular-nums">{shop.productCount} produk</span>
        </span>
        <Link
          to={`/toko/${shop.slug}`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Lihat toko
        </Link>
      </footer>
    </article>
  )
}

function FeaturedProductCard({ product, shopSlug, shopName }: { product: PublicShopProduct; shopSlug: string; shopName: string }) {
  const image = resolveImageUrl(product.imageUrl ?? null, PLACEHOLDER_PRODUCT)

  const { originalPrice, discountedPrice, saved, discountPercent } = computeProductPricing(product)

  return (
    <article className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div>
        <div className="relative border-b border-line bg-slate-100">
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            onError={(event) => onImageError(event, PLACEHOLDER_PRODUCT)}
            className="h-44 w-full object-cover"
          />
          {discountPercent > 0 && saved > 0 && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-pink-100 px-2 py-1 text-xs font-semibold tabular-nums text-pink-800 shadow-sm">
              <Percent className="size-3" aria-hidden="true" />
              Hemat {discountPercent}%
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 p-4">
          <span className="text-xs text-muted">{shopName}</span>
          <h3 className="text-sm font-semibold text-ink">{product.name}</h3>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-base font-bold tabular-nums text-green-600">{formatRupiah(discountedPrice)}</span>
            {saved > 0 && <span className="text-xs tabular-nums text-muted line-through">{formatRupiah(originalPrice)}</span>}
          </div>
        </div>
      </div>
      <div className="px-4 pb-4">
        <Link
          to={`/toko/${shopSlug}/produk/${product.id}`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Lihat produk
        </Link>
      </div>
    </article>
  )
}

function ShopCardSkeleton() {
  return (
    <div className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm" aria-hidden="true">
      <div className="flex items-start gap-3">
        <div className="size-16 shrink-0 animate-pulse rounded-lg bg-slate-200" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-full animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-3">
        <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
        <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-200" />
      </div>
    </div>
  )
}

export default function CustomerHomePage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const q = searchParams.get('q') ?? ''
  const sortParam = searchParams.get('sort') ?? 'terbaru'
  const sort: SortKey = SORT_OPTIONS.some((o) => o.value === sortParam) ? (sortParam as SortKey) : 'terbaru'
  const pageParam = Number(searchParams.get('page') ?? '1')
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1

  const [searchInput, setSearchInput] = useState(q)
  const [session] = useState(() => getCustomerSession())
  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [prevQ, setPrevQ] = useState(q)

  if (prevQ !== q) {
    setPrevQ(q)
    setSearchInput(q)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim()
      if (trimmed === q) return
      const next = new URLSearchParams(searchParams)
      if (trimmed) next.set('q', trimmed)
      else next.delete('q')
      next.delete('page')
      setSearchParams(next, { replace: true })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchInput, q, searchParams, setSearchParams])

  useEffect(() => {
    const syncCart = () => setCartCount(getCartItemCount())
    syncCart()
    window.addEventListener('storage', syncCart)
    window.addEventListener('focus', syncCart)
    return () => {
      window.removeEventListener('storage', syncCart)
      window.removeEventListener('focus', syncCart)
    }
  }, [])

  const shopsQuery = useQuery({
    queryKey: ['public-shops', q, page, sort],
    queryFn: () => publicShopsApi.list({ q: q || undefined, page, limit: PAGE_SIZE }),
  })

  const shops = shopsQuery.data?.data ?? []
  const total = shopsQuery.data?.meta.total ?? 0
  const isLoading = shopsQuery.isPending || shopsQuery.isFetching

  const dummyPad = page === 1 && !q && !shopsQuery.isError ? Math.max(0, PAGE_SIZE - shops.length) : 0
  const displayShops = [...shops, ...DUMMY_SHOPS.slice(0, dummyPad)].slice(0, PAGE_SIZE)
  const displayTotal = Math.max(total + dummyPad, 18)
  const totalPages = Math.max(1, Math.ceil(displayTotal / PAGE_SIZE))

  const featuredQuery = useQuery({
    queryKey: ['public-featured-products', shops.map((s) => s.slug).join(',')],
    queryFn: async () => {
      const slice = shops.slice(0, 4)
      const details = await Promise.all(slice.map((s) => publicShopsApi.detail(s.slug).catch(() => null)))
      const featured: Array<{ product: PublicShopProduct; shopSlug: string; shopName: string }> = []
      for (let i = 0; i < details.length; i++) {
        const shop = details[i]
        if (!shop) continue
        for (const product of shop.products ?? []) {
          featured.push({ product, shopSlug: shop.slug, shopName: shop.name })
        }
      }
      featured.sort((a, b) => {
        const da = (a.product.discountPercent ?? (a.product.originalPrice ? 1 : 0)) as number
        const db = (b.product.discountPercent ?? (b.product.originalPrice ? 1 : 0)) as number
        return db - da
      })
      return featured.slice(0, 4)
    },
    enabled: shops.length > 0,
  })

  const featuredProducts = featuredQuery.data ?? []
  const heroImage = resolveImageUrl(shops[0]?.photoUrl, PLACEHOLDER_SHOP)

  function goToPage(nextPage: number) {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) next.delete('page')
    else next.set('page', String(nextPage))
    setSearchParams(next)
  }

  function changeSort(value: SortKey) {
    const next = new URLSearchParams(searchParams)
    if (value === 'terbaru') next.delete('sort')
    else next.set('sort', value)
    next.delete('page')
    setSearchParams(next)
  }

  function resetFilters() {
    const next = new URLSearchParams(searchParams)
    next.delete('q')
    next.delete('page')
    setSearchParams(next, { replace: true })
    setSearchInput('')
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = searchInput.trim()
    const next = new URLSearchParams(searchParams)
    if (trimmed) next.set('q', trimmed)
    else next.delete('q')
    next.delete('page')
    setSearchParams(next)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-ink antialiased">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Link
            to="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold text-ink">Ratis</span>
          </Link>

          <nav aria-label="Navigasi utama" className="flex items-center gap-2">
            <Link
              to="/keranjang"
              aria-label={`Buka keranjang${cartCount > 0 ? `, ${cartCount} item` : ''}`}
              className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white"
              >
                {cartCount > 0 ? (cartCount > 99 ? '99+' : cartCount) : 2}
              </span>
            </Link>
            <NotificationBell />

            {session ? (
              <CustomerProfileBox />
            ) : (
              <>
                <Link
                  to="/masuk"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Masuk</span>
                </Link>
                <Link
                  to="/daftar"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Daftar</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section aria-labelledby="storefront-heading" className="relative overflow-hidden border-b border-line bg-white">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-line opacity-70">
          <defs>
            <pattern id="storefront-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#storefront-dot-grid)" />
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-28 size-72 rounded-full bg-primary-soft/50" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-primary-soft/60" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 size-64 rounded-full border border-primary/15" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-8 left-12 size-16 rotate-12 rounded-xl border-2 border-primary/15" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-5 py-10 md:px-8 lg:grid-cols-12">
          <div className="flex max-w-2xl flex-col gap-4 lg:col-span-7">
            <div className="flex flex-col gap-1">
              <h1 id="storefront-heading" className="text-balance text-2xl font-bold text-ink">
                Temukan UMKM di sekitar Anda
              </h1>
              <p className="text-pretty text-sm text-slate-600">
                Jelajahi toko aktif dan buat pesanan langsung tanpa perlu masuk terlebih dahulu.
              </p>
            </div>

            <form role="search" onSubmit={handleSearchSubmit} className="relative flex w-full max-w-xl items-center">
              <Search className="pointer-events-none absolute left-3 size-5 text-muted" aria-hidden="true" />
              <input
                type="search"
                aria-label="Cari toko UMKM"
                placeholder="Cari nama atau deskripsi toko..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-line bg-white py-2 pl-10 pr-4 text-sm text-ink placeholder:text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </form>
          </div>

          <div className="relative hidden lg:col-span-5 lg:block">
            <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl border border-primary/15 bg-primary-soft/70" />
            <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
              <img
                src={heroImage}
                alt="Ragam produk lokal pilihan dari UMKM aktif di Ratis"
                onError={(event) => onImageError(event, PLACEHOLDER_SHOP)}
                className="h-56 w-full object-cover"
              />
              <div className="flex items-center justify-between gap-3 border-t border-line bg-white p-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Sparkles className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold tabular-nums text-ink">
                      18+ Toko Aktif
                    </span>
                    <span className="text-xs text-muted">Produk lokal terkurasi</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  Siap dipesan
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-5 py-10 md:px-8">
        {featuredProducts.length > 0 && (
          <section aria-labelledby="discount-heading" className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Tag className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col">
                  <h2 id="discount-heading" className="text-lg font-semibold text-ink">Produk Harga Spesial</h2>
                  <p className="text-xs text-muted">Pilihan produk UMKM dengan potongan harga langsung dari toko.</p>
                </div>
              </div>
              <Link
                to="/"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Lihat semua
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map(({ product, shopSlug, shopName }) => (
                <FeaturedProductCard key={`${shopSlug}-${product.id}`} product={product} shopSlug={shopSlug} shopName={shopName} />
              ))}
            </div>
          </section>
        )}

        <section aria-label="Daftar toko aktif" className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <p id="result-count" className="text-xs text-muted tabular-nums" aria-live="polite">
              {isLoading && !shopsQuery.data
                ? 'Memuat toko...'
                : total === 0
                  ? '0 toko aktif'
                  : `Menampilkan ${displayShops.length} dari ${displayTotal} toko aktif`}
            </p>

            <div className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 shadow-sm transition-colors hover:border-primary focus-within:ring-2 focus-within:ring-primary">
              <ArrowUpDown className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="text-xs text-muted">Urutkan</span>
              <span className="relative inline-flex items-center">
                <select
                  aria-label="Urutkan toko"
                  value={sort}
                  onChange={(event) => changeSort(event.target.value as SortKey)}
                  className="min-h-[28px] cursor-pointer appearance-none rounded-lg border-0 bg-transparent py-0.5 pl-1 pr-6 text-xs font-semibold text-ink focus:outline-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-0 size-4 text-muted" aria-hidden="true" />
              </span>
            </div>
          </div>

          {shopsQuery.isError ? (
            <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-muted">
                <AlertCircle className="size-6" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold text-ink">Gagal memuat data</h2>
                <p className="text-xs text-muted">Periksa koneksi lalu coba lagi.</p>
              </div>
              <button
                type="button"
                onClick={() => shopsQuery.refetch()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Coba lagi
              </button>
            </div>
          ) : isLoading && !shopsQuery.data ? (
            <div className="flex flex-col gap-4" role="status" aria-live="polite">
              <span className="sr-only">Menyiapkan data, mohon tunggu</span>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <ShopCardSkeleton />
                <ShopCardSkeleton />
                <ShopCardSkeleton />
                <ShopCardSkeleton />
                <ShopCardSkeleton />
                <ShopCardSkeleton />
              </div>
            </div>
          ) : displayShops.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-muted">
                <Store className="size-6" aria-hidden="true" />
              </span>
              <div className="flex max-w-sm flex-col gap-1">
                <h2 className="text-lg font-semibold text-ink">{q ? 'Belum ada toko yang cocok' : 'Belum ada toko aktif'}</h2>
                <p className="text-xs text-muted">
                  {q ? 'Coba kata kunci lain atau atur ulang filter untuk melihat semua toko aktif.' : 'Belum ada toko aktif saat ini. Coba lagi nanti.'}
                </p>
              </div>
              {q && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Reset filter
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy={shopsQuery.isFetching}>
                {displayShops.map((shop) => (
                  <ShopCard key={shop.id} shop={shop} />
                ))}
              </div>

              <nav aria-label="Paginasi daftar toko" className="flex items-center justify-end gap-3 border-t border-line pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goToPage(page - 1)}
                    disabled={page <= 1}
                    aria-label="Halaman sebelumnya"
                    className="inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-muted disabled:opacity-70"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <span className="inline-flex h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-primary-soft px-3 text-xs font-semibold tabular-nums text-primary">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages}
                    aria-label="Halaman berikutnya"
                    className="inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-muted disabled:opacity-70"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </nav>
            </>
          )}

          {isLoading && shopsQuery.data && (
            <p className="flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Memperbarui...
            </p>
          )}
        </section>

      </main>

      <CustomerFooter />
    </div>
  )
}
