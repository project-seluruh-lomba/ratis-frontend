import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  TriangleAlert,
  Truck,
  Wallet,
  XCircle,
} from 'lucide-react'
import { publicShopsApi } from '../../lib/api/services'
import type { PublicShopProduct } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import { addToCart, CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import { computeProductPricing } from '../../lib/pricing'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const PLACEHOLDER_SHOP = '/placeholder-shop.svg'
const PLACEHOLDER_PRODUCT = '/placeholder-product.svg'

type SortKey = 'terbaru' | 'price-asc' | 'price-desc' | 'name-asc'

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'terbaru', label: 'Urutkan: Terbaru' },
  { value: 'price-asc', label: 'Harga terendah' },
  { value: 'price-desc', label: 'Harga tertinggi' },
  { value: 'name-asc', label: 'Nama A-Z' },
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

function onImageError(event: React.SyntheticEvent<HTMLImageElement>, placeholder: string) {
  const img = event.currentTarget
  if (img.src.endsWith(placeholder)) return
  img.src = placeholder
}

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

export default function CustomerStorePage() {
  const { slug = '' } = useParams()

  const [searchInput, setSearchInput] = useState('')
  const [activeCategory, setActiveCategory] = useState('Semua')
  const [sort, setSort] = useState<SortKey>('terbaru')
  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [toast, setToast] = useState<string | null>(null)

  const shopQuery = useQuery({
    queryKey: ['public-shop', slug],
    queryFn: () => publicShopsApi.detail(slug),
    enabled: Boolean(slug),
  })

  const shop = shopQuery.data ?? null
  const products = useMemo(() => shop?.products ?? [], [shop])

  const categories = useMemo(() => {
    const names = products
      .map((product) => product.category?.name)
      .filter((name): name is string => Boolean(name))
    return Array.from(new Set(names))
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = searchInput.trim().toLowerCase()
    const list = products.filter((product) => {
      const matchQuery = !query || product.name.toLowerCase().includes(query)
      const matchCategory = activeCategory === 'Semua' || product.category?.name === activeCategory
      return matchQuery && matchCategory
    })
    if (sort === 'price-asc') {
      return [...list].sort((a, b) => computeProductPricing(a).discountedPrice - computeProductPricing(b).discountedPrice)
    }
    if (sort === 'price-desc') {
      return [...list].sort((a, b) => computeProductPricing(b).discountedPrice - computeProductPricing(a).discountedPrice)
    }
    if (sort === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'id'))
    }
    return list
  }, [products, searchInput, activeCategory, sort])

  const hasFilter = searchInput.trim().length > 0 || activeCategory !== 'Semua' || sort !== 'terbaru'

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
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  function resetFilters() {
    setSearchInput('')
    setActiveCategory('Semua')
    setSort('terbaru')
  }

  function handleAddToCart(product: PublicShopProduct) {
    if (!shop || product.stock <= 0) return
    addToCart(shop.slug, shop.name, {
      productId: product.id,
      name: product.name,
      price: computeProductPricing(product).discountedPrice,
      imageUrl: product.imageUrl ?? null,
      stockUnit: product.stockUnit ?? 'pcs',
      stock: product.stock,
    }, 1)
    setCartCount(getCartItemCount())
    setToast(`${product.name} ditambahkan ke keranjang.`)
  }

  const session = getCustomerSession()
  const shopPhone = shop?.phone ?? null
  const waNumber = shopPhone ? shopPhone.replace(/\D/g, '').replace(/^0/, '62') : null

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-ink antialiased">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Link to="/" className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white"><Store className="size-5" aria-hidden="true" /></span>
            <span className="text-lg font-semibold text-ink">Ratis</span>
          </Link>
          <nav aria-label="Navigasi utama" className="flex items-center gap-2">
            <Link to="/keranjang" aria-label={`Buka keranjang${cartCount > 0 ? `, ${cartCount} item` : ''}`} className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white">{cartCount > 99 ? '99+' : cartCount}</span>
            </Link>
            <NotificationBell />
            {session ? (
              <CustomerProfileBox />
            ) : (
              <>
                <Link to="/masuk" className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="hidden sm:inline">Masuk</span><span className="sm:hidden">Masuk</span></Link>
                <Link to="/daftar" className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Daftar</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {toast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-20 z-40 flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 shadow-lg">
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 className="size-3.5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold text-ink">{toast}</span>
        </div>
      )}

      <main className="relative w-full flex-1 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[360px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60"><defs><pattern id="shop-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#shop-dot-grid)" /></svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-16 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-16 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-8 px-5 py-6 md:px-8">
          {shopQuery.isError ? (
            <div className="mx-auto w-full max-w-7xl py-6">
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-muted"><AlertCircle className="size-6" aria-hidden="true" /></span>
                <div className="flex max-w-sm flex-col gap-1">
                  <h1 className="text-lg font-semibold text-ink">Toko tidak ditemukan</h1>
                  <p className="text-xs text-muted">Toko tidak tersedia atau sedang tidak aktif. Periksa kembali tautan toko lalu coba lagi.</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link to="/" className={secondaryBtn}><ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke Beranda</Link>
                  <button type="button" onClick={() => shopQuery.refetch()} className={primaryBtn}><RefreshCw className="size-4" aria-hidden="true" /> Coba lagi</button>
                </div>
              </div>
            </div>
          ) : shopQuery.isPending || !shop ? (
            <StoreSkeleton />
          ) : (
            <>
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
                  <Link to="/" className="inline-flex items-center gap-1 rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft className="size-4" aria-hidden="true" /> Beranda</Link>
                  <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                  <span className="font-semibold text-ink" aria-current="page">{shop.name}</span>
                </nav>
                <span className="inline-flex items-center gap-1 self-start rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary sm:self-auto"><ShieldCheck className="size-3.5" aria-hidden="true" /> Toko UMKM terverifikasi</span>
              </div>

              <section aria-labelledby="shop-title" className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:col-span-8">
                  <div aria-hidden="true" className="relative h-24 overflow-hidden border-b border-line bg-primary-soft/60">
                    <span className="absolute -left-10 -top-10 size-36 rounded-full bg-primary/10" />
                    <span className="absolute -bottom-12 right-12 size-44 rounded-full border border-primary/15 bg-white/65" />
                    <span className="absolute right-8 top-4 size-8 rotate-12 rounded-lg border-2 border-primary/20" />
                  </div>
                  <div className="flex flex-col items-start gap-6 px-6 pb-6 sm:flex-row">
                    <div className="relative z-10 -mt-12 shrink-0">
                      <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2 translate-y-2 rounded-xl border border-primary/20 bg-primary-soft sm:block" />
                      <img
                        src={resolveImageUrl(shop.photoUrl ?? null, PLACEHOLDER_SHOP)}
                        alt={`Foto toko ${shop.name}`}
                        onError={(event) => onImageError(event, PLACEHOLDER_SHOP)}
                        className="relative size-28 rounded-xl border-2 border-white bg-slate-100 object-cover shadow-sm md:size-36"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-3 pt-4 sm:pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 id="shop-title" className="text-balance text-2xl font-bold text-ink">{shop.name}</h1>
                        <span role="status" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800"><CheckCircle2 className="size-3.5" aria-hidden="true" /> Aktif</span>
                      </div>
                      <p className="max-w-prose text-pretty text-sm text-slate-600">{shop.description ?? 'Toko ini belum menambahkan deskripsi.'}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600"><Package className="size-3.5 text-primary" aria-hidden="true" /> Produk lokal</span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600"><RefreshCw className="size-3.5 text-primary" aria-hidden="true" /> Stok langsung toko</span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600"><Truck className="size-3.5 text-primary" aria-hidden="true" /> Ambil &amp; antar</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 border-t border-line pt-3 sm:grid-cols-2">
                        <div className="flex items-start gap-1.5"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">{shop.address ?? 'Alamat belum diisi'}</span></div>
                        {shopPhone && waNumber ? (
                          <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded text-xs text-slate-600 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span aria-hidden="true" className="text-green-600">&#9679;</span><span className="tabular-nums">{shopPhone}</span></a>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600"><span aria-hidden="true" className="text-slate-400">&#9679;</span><span>Nomor toko belum tersedia</span></div>
                        )}
                        <div className="flex items-center gap-1.5"><Clock className="size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600">Konfirmasi jam buka ke toko</span></div>
                        <div className="flex items-center gap-1.5"><Package className="size-4 shrink-0 text-primary" aria-hidden="true" /><span className="text-xs text-slate-600 tabular-nums">{products.length} produk aktif</span></div>
                      </div>
                    </div>
                  </div>
                </div>

                <aside aria-label="Ringkasan belanja di toko" className="relative flex lg:col-span-4">
                  <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2 translate-y-2 rounded-2xl border border-primary/15 bg-primary-soft/75 sm:block" />
                  <div className="relative flex w-full flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary">Ringkasan toko</span>
                      <h2 className="text-lg font-semibold text-ink">Satu pesanan satu toko</h2>
                      <p className="text-pretty text-xs text-muted">Produk yang Anda tambahkan akan dikelompokkan ke keranjang khusus {shop.name}.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3"><span className="text-xs text-slate-600">Produk aktif</span><span className="text-lg font-bold tabular-nums text-ink">{products.length}</span></div>
                      <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3"><span className="text-xs text-slate-600">Kategori</span><span className="text-lg font-bold tabular-nums text-ink">{categories.length}</span></div>
                    </div>
                    <div className="flex items-start gap-3 rounded-xl border border-line bg-primary-soft p-4">
                      <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <div className="flex flex-col gap-1">
                        <h3 className="text-sm font-semibold text-ink">Pembayaran di luar sistem</h3>
                        <p className="text-xs text-slate-600">Bayar langsung ke toko; Ratis tidak memproses pembayaran.</p>
                      </div>
                    </div>
                  </div>
                </aside>
              </section>

              <section aria-label="Informasi layanan toko" className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Store className="size-5" aria-hidden="true" /></span>
                  <div className="flex flex-col gap-1"><h2 className="text-sm font-semibold text-ink">Ambil di toko atau antar</h2><p className="text-pretty text-xs text-muted">Pilih pengambilan di lokasi atau pengantaran ke alamat saat checkout.</p></div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><RefreshCw className="size-5" aria-hidden="true" /></span>
                  <div className="flex flex-col gap-1"><h2 className="text-sm font-semibold text-ink">Stok langsung dari toko</h2><p className="text-pretty text-xs text-muted">Jumlah ketersediaan produk diperbarui langsung oleh {shop.name}.</p></div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Wallet className="size-5" aria-hidden="true" /></span>
                  <div className="flex flex-col gap-1"><h2 className="text-sm font-semibold text-ink">Pembayaran transparan</h2><p className="text-pretty text-xs text-muted">Pelanggan membayar tunai atau transfer langsung ke rekening toko.</p></div>
                </div>
              </section>

              <section aria-label="Filter katalog produk" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                  <form role="search" onSubmit={(event) => event.preventDefault()} className="relative flex w-full items-center md:max-w-md">
                    <Search className="pointer-events-none absolute left-3 size-5 text-muted" aria-hidden="true" />
                    <input type="search" aria-label={`Cari produk di ${shop.name}`} placeholder={`Cari produk di ${shop.name}...`} value={searchInput} onChange={(event) => setSearchInput(event.target.value)} className="min-h-[44px] w-full rounded-xl border border-line bg-white py-2 pl-10 pr-4 text-sm text-ink placeholder:text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  </form>
                  <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
                    <span className="text-xs text-muted tabular-nums" aria-live="polite">Menampilkan {filteredProducts.length} produk</span>
                    <div className="relative inline-flex items-center">
                      <ArrowUpDown className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <select aria-label="Urutkan produk" value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="min-h-[44px] cursor-pointer appearance-none rounded-xl border border-line bg-white py-2 pl-9 pr-8 text-xs font-semibold text-ink transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                        {SORT_OPTIONS.map((option) => (<option key={option.value} value={option.value}>{option.label}</option>))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-muted" aria-hidden="true" />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <div role="group" aria-label="Filter kategori produk" className="flex flex-wrap items-center gap-2">
                    {['Semua', ...categories].map((category) => {
                      const selected = activeCategory === category
                      return (
                        <button key={category} type="button" onClick={() => setActiveCategory(category)} aria-pressed={selected} className={`inline-flex min-h-[36px] items-center justify-center rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink hover:bg-primary-soft hover:text-primary'}`}>{category}</button>
                      )
                    })}
                  </div>
                  {hasFilter && (
                    <button type="button" onClick={resetFilters} className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-full border border-line bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><RotateCcw className="size-3.5" aria-hidden="true" /> Reset filter</button>
                  )}
                </div>
              </section>

              <section aria-labelledby="catalog-heading" className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="catalog-heading" className="text-lg font-semibold text-ink">Katalog produk</h2>
                  <span className="text-xs text-muted">Stok diperbarui langsung oleh toko</span>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white px-5 py-12 text-center">
                    <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary"><Search className="size-6" aria-hidden="true" /></span>
                    <div className="flex max-w-md flex-col gap-1">
                      <h3 className="text-lg font-semibold text-ink">Tidak ada produk yang cocok</h3>
                      <p className="text-xs text-muted">Coba ubah kata kunci pencarian atau pilih kategori lain di toko {shop.name}.</p>
                    </div>
                    <button type="button" onClick={resetFilters} className={secondaryBtn}><RotateCcw className="size-4" aria-hidden="true" /> Reset filter</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredProducts.map((product) => {
                      const pricing = computeProductPricing(product)
                      const unit = product.stockUnit ?? 'pcs'
                      const stock = product.stock ?? 0
                      const minStock = typeof product.minStock === 'number' ? product.minStock : 5
                      const isOut = stock <= 0
                      const isLow = !isOut && stock <= minStock
                      const productHref = `/toko/${shop.slug}/produk/${product.id}`
                      return (
                        <article key={product.id} className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-colors hover:border-primary/40">
                          <Link to={productHref} className="relative block overflow-hidden bg-slate-100">
                            <img src={resolveImageUrl(product.imageUrl ?? null, PLACEHOLDER_PRODUCT)} alt={product.name} loading="lazy" onError={(event) => onImageError(event, PLACEHOLDER_PRODUCT)} className="h-48 w-full object-cover" />
                            {product.category?.name && (<span className="absolute left-2 top-2 inline-flex items-center rounded-full border border-line bg-white px-2 py-1 text-xs font-semibold text-ink">{product.category.name}</span>)}
                            {isOut && (<span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-800"><XCircle className="size-3.5" aria-hidden="true" /> Stok habis</span>)}
                            {isLow && (<span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800"><TriangleAlert className="size-3.5" aria-hidden="true" /> Stok menipis</span>)}
                          </Link>
                          <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                            <div className="flex flex-col gap-1">
                              <Link to={productHref} className="rounded text-sm font-semibold text-ink transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{product.name}</Link>
                              <span className={`text-xs tabular-nums ${isOut ? 'text-red-600' : isLow ? 'text-amber-700' : 'text-muted'}`}>{isOut ? 'Stok habis' : isLow ? `Sisa stok: ${stock} ${unit}` : `Stok: ${stock} ${unit}`}</span>
                            </div>
                            <div className="flex flex-col gap-3 border-t border-line pt-3">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="flex items-baseline gap-2">
                                  <span className={`text-base font-bold tabular-nums ${isOut ? 'text-ink' : 'text-primary'}`}>{formatRupiah(pricing.discountedPrice)}</span>
                                  {pricing.saved > 0 && (<span className="text-xs tabular-nums text-muted line-through">{formatRupiah(pricing.originalPrice)}</span>)}
                                </div>
                                <span className="text-xs text-muted">per {unit}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Link to={productHref} className={secondaryBtn}>Detail</Link>
                                <button type="button" onClick={() => handleAddToCart(product)} disabled={isOut} className={`${primaryBtn} flex-1`}>
                                  <Plus className="size-4" aria-hidden="true" /> {isOut ? 'Stok habis' : 'Tambah ke keranjang'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      <CustomerFooter />
    </div>
  )
}

const primaryBtn = 'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500'
const secondaryBtn = 'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

function StoreSkeleton() {
  return (
    <div className="flex flex-col gap-8" role="status" aria-live="polite">
      <span className="sr-only">Menyiapkan data toko, mohon tunggu</span>
      <div className="h-64 animate-pulse rounded-2xl border border-line bg-white" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
        <div className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
        <div className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
      </div>
      <div className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl border border-line bg-white" />
        <div className="h-80 animate-pulse rounded-2xl border border-line bg-white" />
        <div className="h-80 animate-pulse rounded-2xl border border-line bg-white" />
      </div>
    </div>
  )
}
