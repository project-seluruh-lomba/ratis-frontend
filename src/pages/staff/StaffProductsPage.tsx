import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Info,
  Package,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react'
import { staffApi } from '../../lib/api/services'
import type {
  StaffCategory,
  StaffProduct,
  StaffStockMovement,
} from '../../lib/api/types'
import { getStaffSession } from '../../lib/staff-auth'

type ToastState = {
  message: string
  tone: 'success' | 'info' | 'danger'
}

const pageSize = 10
const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp ${numberFormatter.format(value)}`
}

function formatDateTimeWib(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function stockBadge(product: StaffProduct) {
  if (product.isOutOfStock) {
    return {
      label: 'Stok habis',
      className: 'bg-[#fee2e2] text-[#b91c1c]',
    }
  }
  if (product.isLowStock) {
    return {
      label: 'Stok menipis',
      className: 'bg-[#fef3c7] text-[#b45309]',
    }
  }
  return {
    label: 'Stok aman',
    className: 'bg-[#dcfce7] text-[#15803d]',
  }
}

const movementKindMeta: Record<
  StaffStockMovement['kind'],
  { label: string; className: string }
> = {
  penjualan: { label: 'Penjualan', className: 'bg-[#fee2e2] text-[#b91c1c]' },
  pembatalan: { label: 'Pembatalan', className: 'bg-[#dcfce7] text-[#15803d]' },
  stok_awal: { label: 'Stok Awal', className: 'bg-[#e0e7ff] text-[#4f46e5]' },
  penyesuaian: { label: 'Penyesuaian', className: 'bg-[#fef3c7] text-[#b45309]' },
}

export default function StaffProductsPage() {
  const session = getStaffSession()
  const [products, setProducts] = useState<StaffProduct[]>([])
  const [categories, setCategories] = useState<StaffCategory[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [stockFilter, setStockFilter] = useState<'semua' | 'menipis'>('semua')
  const [statusFilter, setStatusFilter] = useState<'semua' | 'aktif' | 'nonaktif'>('semua')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const [selected, setSelected] = useState<StaffProduct | null>(null)
  const [history, setHistory] = useState<StaffStockMovement[]>([])
  const [historyTotal, setHistoryTotal] = useState(0)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyType, setHistoryType] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [adjustDirection, setAdjustDirection] = useState<'tambah' | 'kurangi'>('tambah')
  const [adjustQuantity, setAdjustQuantity] = useState('1')
  const [adjustReason, setAdjustReason] = useState('')
  const [adjustNote, setAdjustNote] = useState('')
  const [adjustSaving, setAdjustSaving] = useState(false)
  const [adjustError, setAdjustError] = useState<string | null>(null)

  const readOnly = session?.storeStatus !== 'aktif'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadProducts = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true)
      try {
        const result = await staffApi.products({
          q: query || undefined,
          categoryId: categoryId || undefined,
          lowStock: stockFilter === 'menipis' ? 'true' : undefined,
          isActive:
            statusFilter === 'semua' ? undefined : statusFilter === 'aktif' ? 'true' : 'false',
          page,
          limit: pageSize,
        })
        setProducts(result.data)
        setTotal(result.meta.total)
        setError(null)
      } catch (err: any) {
        setError(err?.userMessage || 'Gagal memuat produk.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [categoryId, page, query, statusFilter, stockFilter],
  )

  useEffect(() => {
    setLoading(true)
    void loadProducts(true)
  }, [loadProducts])

  useEffect(() => {
    staffApi
      .categories()
      .then((result) => setCategories(result))
      .catch(() => setCategories([]))
  }, [])

  useEffect(() => {
    const handleRefresh = () => {
      void loadProducts()
      if (selected) void loadHistory(selected.id, historyPage, historyType)
    }
    window.addEventListener('ratis:staff-refresh', handleRefresh)
    return () => window.removeEventListener('ratis:staff-refresh', handleRefresh)
  }, [loadProducts, selected, historyPage, historyType])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  async function loadHistory(productId: string, nextPage: number, type: string) {
    setHistoryLoading(true)
    try {
      const result = await staffApi.stockMovements(productId, {
        type: type || undefined,
        page: nextPage,
        limit: 10,
      })
      setHistory(result.data)
      setHistoryTotal(result.meta.total)
      setHistoryError(null)
    } catch (err: any) {
      setHistoryError(err?.userMessage || 'Gagal memuat riwayat stok.')
    } finally {
      setHistoryLoading(false)
    }
  }

  function showToast(message: string, tone: ToastState['tone'] = 'success') {
    setToast({ message, tone })
  }

  async function openDetail(product: StaffProduct) {
    setSelected(product)
    setHistoryPage(1)
    setHistoryType('')
    setHistory([])
    setHistoryTotal(0)
    await loadHistory(product.id, 1, '')
  }

  function changeHistoryType(type: string) {
    if (!selected) return
    setHistoryType(type)
    setHistoryPage(1)
    void loadHistory(selected.id, 1, type)
  }

  function changeHistoryPage(next: number) {
    if (!selected) return
    setHistoryPage(next)
    void loadHistory(selected.id, next, historyType)
  }

  function openAdjust(product: StaffProduct) {
    setSelected(product)
    setAdjustDirection('tambah')
    setAdjustQuantity('1')
    setAdjustReason('')
    setAdjustNote('')
    setAdjustError(null)
    setAdjustOpen(true)
  }

  const adjustDelta = useMemo(() => {
    const quantity = Number(adjustQuantity)
    if (!Number.isFinite(quantity)) return 0
    return (adjustDirection === 'tambah' ? 1 : -1) * Math.trunc(quantity)
  }, [adjustDirection, adjustQuantity])

  const nextStock = selected ? selected.stock + adjustDelta : 0
  const adjustReasonTrimmed = adjustReason.trim()
  const adjustValid =
    !!selected &&
    Math.abs(adjustDelta) > 0 &&
    nextStock >= 0 &&
    adjustReasonTrimmed.length >= 5 &&
    adjustReasonTrimmed.length <= 200

  async function submitAdjustment() {
    if (!selected || !adjustValid || readOnly || adjustSaving) return
    setAdjustSaving(true)
    setAdjustError(null)
    try {
      const result: any = await staffApi.adjustStock(selected.id, {
        quantityDelta: adjustDelta,
        reason: adjustReasonTrimmed,
        ...(adjustNote.trim() ? { note: adjustNote.trim() } : {}),
      })
      const updated: StaffProduct = result.product
      setProducts((current) =>
        current.map((product) => (product.id === updated.id ? updated : product)),
      )
      setSelected(updated)
      setAdjustOpen(false)
      showToast(
        `Stok ${updated.name} berhasil diperbarui menjadi ${updated.stock} ${updated.stockUnit}.`,
      )
      window.dispatchEvent(new Event('ratis:staff-data-changed'))
      await loadHistory(updated.id, 1, historyType)
      setHistoryPage(1)
    } catch (err: any) {
      setAdjustError(err?.userMessage || 'Gagal menyesuaikan stok.')
    } finally {
      setAdjustSaving(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, total)
  const historyTotalPages = Math.max(1, Math.ceil(historyTotal / 10))
  const hasFilters =
    query.length > 0 ||
    categoryId !== '' ||
    stockFilter !== 'semua' ||
    statusFilter !== 'semua'

  if (!session) {
    return null
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-12 pt-6 sm:px-8 lg:pt-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
            Produk & Stok
          </h1>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Pantau katalog dan jaga akurasi stok toko {session.storeName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadProducts()}
          disabled={refreshing}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-slate-700 transition hover:border-primary/30 hover:text-primary disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
      </div>

      {readOnly && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11.5px] text-amber-900">
          <AlertTriangle className="size-4 shrink-0" />
          Toko sedang tidak aktif. Penyesuaian stok dinonaktifkan.
        </div>
      )}

      <section className="mt-5 rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama produk..."
              className="h-10 w-full rounded-xl border border-line bg-[#f8fafc] pl-10 pr-3 text-[12px] text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value)
                setPage(1)
              }}
              className="h-10 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-slate-700 outline-none focus:border-primary"
            >
              <option value="">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(event) => {
                setStockFilter(event.target.value as typeof stockFilter)
                setPage(1)
              }}
              className="h-10 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-slate-700 outline-none focus:border-primary"
            >
              <option value="semua">Semua stok</option>
              <option value="menipis">Stok menipis</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as typeof statusFilter)
                setPage(1)
              }}
              className="h-10 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-slate-700 outline-none focus:border-primary"
            >
              <option value="semua">Semua status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch('')
                setQuery('')
                setCategoryId('')
                setStockFilter('semua')
                setStatusFilter('semua')
                setPage(1)
              }}
              disabled={!hasFilters}
              className="h-10 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-slate-600 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-16 animate-pulse rounded-xl bg-slate-50" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle className="mx-auto size-8 text-amber-500" />
            <p className="mt-2 text-sm font-bold text-ink">Gagal memuat produk</p>
            <p className="mt-1 text-xs text-slate-500">{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[12px] font-semibold text-white hover:bg-[#093d39]"
            >
              <RefreshCw className="size-4" />
              Coba Lagi
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="p-10 text-center">
            <Package className="mx-auto size-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-ink">Tidak ada produk</p>
            <p className="mt-1 text-xs text-slate-500">
              Belum ada produk yang cocok dengan filter saat ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {products.map((product) => {
              const badge = stockBadge(product)
              return (
                <article key={product.id} className="p-4 transition hover:bg-[#fafbff]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4ff] text-[#2563eb]">
                        <Package className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[13px] font-extrabold text-ink">
                            {product.name}
                          </p>
                          <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${badge.className}`}>
                            {badge.label}
                          </span>
                          {!product.isActive && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-500">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[10.5px] text-slate-500">
                          {product.sku} - {product.category} - {formatRupiah(product.price)} /{' '}
                          {product.detail}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:w-[330px]">
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                          Stok
                        </p>
                        <p className="mt-0.5 text-[13px] font-extrabold text-ink">
                          {product.stock} {product.stockUnit}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                          Minimum
                        </p>
                        <p className="mt-0.5 text-[13px] font-extrabold text-ink">
                          {product.minStock} {product.stockUnit}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                          Terjual
                        </p>
                        <p className="mt-0.5 text-[13px] font-extrabold text-ink">
                          {product.sold} {product.soldUnit}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => void openDetail(product)}
                        className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[11px] font-bold text-slate-700 transition hover:border-primary/30 hover:text-primary"
                      >
                        <Info className="size-3.5" />
                        Detail
                      </button>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => openAdjust(product)}
                        className="flex h-9 items-center gap-1.5 rounded-lg bg-[#0b4a45] px-3 text-[11px] font-bold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                      >
                        <SlidersHorizontal className="size-3.5" />
                        Sesuaikan Stok
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-slate-500">
            Menampilkan{' '}
            <span className="font-bold text-ink">
              {start}-{end}
            </span>{' '}
            dari <span className="font-bold text-ink">{total}</span> produk
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={safePage === 1}
              aria-label="Halaman sebelumnya"
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="px-2 text-[11.5px] font-semibold text-slate-600">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={safePage === totalPages}
              aria-label="Halaman berikutnya"
              className="flex size-9 items-center justify-center rounded-lg border border-line bg-white text-slate-500 transition hover:border-primary/30 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      {selected && !adjustOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setSelected(null)}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-detail-title"
            className="relative max-h-[calc(100vh-2rem)] w-full max-w-[760px] overflow-y-auto rounded-2xl border border-line bg-white shadow-[0_24px_64px_rgba(15,23,42,0.24)]"
          >
            <div className="flex items-start gap-3 border-b border-line p-5">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4ff] text-[#2563eb]">
                <Package className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="product-detail-title"
                  className="text-[18px] font-extrabold leading-snug tracking-tight text-ink"
                >
                  {selected.name}
                </h2>
                <p className="mt-1 text-[11.5px] text-slate-500">
                  {selected.sku} - {selected.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup detail produk"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: 'Harga', value: formatRupiah(selected.price) },
                  { label: 'Stok', value: `${selected.stock} ${selected.stockUnit}` },
                  { label: 'Minimum', value: `${selected.minStock} ${selected.stockUnit}` },
                  { label: 'Terjual', value: `${selected.sold} ${selected.soldUnit}` },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-[#f8fafc] p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                      {item.label}
                    </p>
                    <p className="mt-1 text-[13px] font-extrabold text-ink">{item.value}</p>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Deskripsi
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-600">
                  {selected.description || 'Belum ada deskripsi produk.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${stockBadge(selected).className}`}>
                  {stockBadge(selected).label}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    selected.isActive
                      ? 'bg-[#dcfce7] text-[#15803d]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {selected.isActive ? 'Produk aktif' : 'Produk nonaktif'}
                </span>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => openAdjust(selected)}
                  className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0b4a45] px-3 text-[11px] font-bold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  <SlidersHorizontal className="size-3.5" />
                  Sesuaikan Stok
                </button>
              </div>

              <div className="rounded-xl border border-line">
                <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
                  <History className="size-4 text-slate-500" />
                  <p className="min-w-0 flex-1 text-[12.5px] font-bold text-ink">
                    Riwayat Stok
                  </p>
                  <select
                    value={historyType}
                    onChange={(event) => changeHistoryType(event.target.value)}
                    className="h-8 rounded-lg border border-line bg-white px-2 text-[10.5px] font-semibold text-slate-700 outline-none focus:border-primary"
                  >
                    <option value="">Semua jenis</option>
                    <option value="penjualan">Penjualan</option>
                    <option value="pembatalan">Pembatalan</option>
                    <option value="stok_awal">Stok awal</option>
                    <option value="penyesuaian">Penyesuaian</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void loadHistory(selected.id, historyPage, historyType)}
                    className="flex size-8 items-center justify-center rounded-lg border border-line text-slate-500 hover:border-primary/30 hover:text-primary"
                    aria-label="Muat ulang riwayat"
                  >
                    <RefreshCw className={`size-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {historyLoading ? (
                  <div className="space-y-2 p-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-50" />
                    ))}
                  </div>
                ) : historyError ? (
                  <p className="p-4 text-center text-[11px] text-red-600">{historyError}</p>
                ) : history.length === 0 ? (
                  <p className="p-5 text-center text-[11px] text-slate-500">
                    Belum ada riwayat stok untuk produk ini.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {history.map((movement) => {
                      const meta = movementKindMeta[movement.kind]
                      return (
                        <div key={movement.id} className="p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${meta.className}`}>
                              {meta.label}
                            </span>
                            <span
                              className={`text-[11px] font-extrabold ${
                                movement.delta > 0 ? 'text-emerald-600' : 'text-red-600'
                              }`}
                            >
                              {movement.delta > 0 ? '+' : ''}
                              {movement.delta} {selected.stockUnit}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {movement.stockBefore} menjadi {movement.stockAfter}
                            </span>
                            <span className="ml-auto text-[9.5px] text-slate-400">
                              {formatDateTimeWib(movement.createdAt)} WIB
                            </span>
                          </div>
                          <p className="mt-1 text-[10.5px] leading-relaxed text-slate-600">
                            {movement.reason}
                            {movement.orderCode ? ` - Pesanan ${movement.orderCode}` : ''}
                            {movement.actor?.name ? ` - oleh ${movement.actor.name}` : ''}
                          </p>
                          {movement.note && (
                            <p className="mt-0.5 text-[10px] italic text-slate-400">
                              {movement.note}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-line px-3 py-2">
                  <p className="text-[9.5px] text-slate-500">
                    {historyTotal} pergerakan stok
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => changeHistoryPage(historyPage - 1)}
                      disabled={historyPage <= 1}
                      className="flex size-7 items-center justify-center rounded-md border border-line text-slate-500 disabled:opacity-40"
                      aria-label="Riwayat sebelumnya"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <span className="px-1 text-[9.5px] font-semibold text-slate-600">
                      {historyPage} / {historyTotalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeHistoryPage(historyPage + 1)}
                      disabled={historyPage >= historyTotalPages}
                      className="flex size-7 items-center justify-center rounded-md border border-line text-slate-500 disabled:opacity-40"
                      aria-label="Riwayat berikutnya"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selected && adjustOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setAdjustOpen(false)}
            aria-hidden
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="adjust-stock-title"
            className="relative max-h-[calc(100vh-2rem)] w-full max-w-[460px] overflow-y-auto rounded-2xl border border-line bg-white shadow-[0_24px_64px_rgba(15,23,42,0.24)]"
          >
            <div className="flex items-start gap-3 border-b border-line p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
                <SlidersHorizontal className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="adjust-stock-title"
                  className="text-[16px] font-extrabold leading-snug tracking-tight text-ink"
                >
                  Sesuaikan Stok
                </h2>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{selected.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                aria-label="Tutup penyesuaian stok"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustDirection('tambah')}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-[12px] font-bold transition ${
                    adjustDirection === 'tambah'
                      ? 'border-primary bg-primary-soft/30 text-primary'
                      : 'border-line bg-white text-slate-600 hover:border-primary/30'
                  }`}
                >
                  <PackagePlus className="size-4" />
                  Tambah
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustDirection('kurangi')}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-[12px] font-bold transition ${
                    adjustDirection === 'kurangi'
                      ? 'border-red-300 bg-red-50 text-red-700'
                      : 'border-line bg-white text-slate-600 hover:border-red-200'
                  }`}
                >
                  <PackageMinus className="size-4" />
                  Kurangi
                </button>
              </div>

              <div>
                <label
                  htmlFor="stock-quantity"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600"
                >
                  Jumlah ({selected.stockUnit}) <span className="text-red-500">*</span>
                </label>
                <input
                  id="stock-quantity"
                  type="number"
                  min={1}
                  step={1}
                  value={adjustQuantity}
                  onChange={(event) => setAdjustQuantity(event.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-[13px] font-semibold text-ink outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#f8fafc] p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                    Stok sebelum
                  </p>
                  <p className="mt-1 text-[16px] font-extrabold text-ink">
                    {selected.stock} {selected.stockUnit}
                  </p>
                </div>
                <div
                  className={`rounded-xl p-3 ${
                    nextStock < 0 ? 'bg-red-50' : 'bg-[#ecfdf5]'
                  }`}
                >
                  <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">
                    Stok sesudah
                  </p>
                  <p
                    className={`mt-1 text-[16px] font-extrabold ${
                      nextStock < 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {nextStock} {selected.stockUnit}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="stock-reason"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600"
                  >
                    Alasan <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[9.5px] text-slate-400">
                    {adjustReasonTrimmed.length} / 200
                  </span>
                </div>
                <textarea
                  id="stock-reason"
                  value={adjustReason}
                  onChange={(event) => setAdjustReason(event.target.value.slice(0, 200))}
                  rows={3}
                  placeholder="Contoh: Penyesuaian hasil stock opname pagi"
                  className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white p-3 text-[12px] leading-relaxed text-ink outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                <p className="mt-1 text-[9.5px] text-slate-400">Wajib 5 sampai 200 karakter.</p>
              </div>

              <div>
                <label
                  htmlFor="stock-note"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600"
                >
                  Catatan opsional
                </label>
                <input
                  id="stock-note"
                  value={adjustNote}
                  onChange={(event) => setAdjustNote(event.target.value.slice(0, 300))}
                  placeholder="Keterangan tambahan"
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-[12px] text-ink outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {adjustError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[11px] text-red-800">
                  <XCircle className="mt-0.5 size-4 shrink-0" />
                  {adjustError}
                </div>
              )}

              <div className="flex items-center gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="h-11 flex-1 rounded-xl border border-line bg-white text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={!adjustValid || adjustSaving || readOnly}
                  onClick={() => void submitAdjustment()}
                  className="flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#0b4a45] px-4 text-[11.5px] font-bold text-white transition hover:bg-[#093d39] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  <CheckCircle2 className="size-4" />
                  {adjustSaving ? 'Menyimpan...' : 'Simpan Penyesuaian'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 right-4 z-[80] flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl border px-4 py-3 text-[12.5px] font-medium shadow-lg lg:bottom-6 lg:right-6 ${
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
