import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Info,
  Loader2,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  ShoppingCart,
  Store,
} from 'lucide-react'
import { customerChatApi, publicShopsApi } from '../../lib/api/services'
import type { ChatMessage, ChatShopRef } from '../../lib/api/types'
import { getCustomerSession } from '../../lib/customer-auth'
import { CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const MAX_MESSAGE_LENGTH = 1000
const PRODUCT_PLACEHOLDER = '/product-1.svg'
const QUICK_REPLIES = [
  'Apakah stok masih tersedia?',
  'Bisa ambil di toko hari ini?',
  'Jam buka sampai pukul berapa?',
]

function apiOrigin(): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
  return base.replace(/\/api\/?$/, '')
}

function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/') || url.startsWith('data:')) return url
  return `${apiOrigin()}/uploads/${url}`.replace(/([^:]\/)\/+/g, '$1')
}

function formatRupiah(value: number): string {
  return `Rp${value.toLocaleString('id-ID')}`
}

function formatClock(iso: string): string {
  const date = new Date(iso)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} WIB`
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function formatDatePill(iso: string): string {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  const formatted = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
  if (sameDay(date, today)) return `Hari ini · ${formatted}`
  if (sameDay(date, yesterday)) return `Kemarin · ${formatted}`
  return formatted
}

function formatConversationTime(iso: string): string {
  const date = new Date(iso)
  if (sameDay(date, new Date())) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (sameDay(date, yesterday)) return 'Kemarin'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date)
}

function ShopAvatar({ shop, className = '' }: { shop: ChatShopRef; className?: string }) {
  const image = resolveImageUrl(shop.photoUrl)
  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-primary-soft text-primary ${className}`}>
      {image ? (
        <img src={image} alt="" className="size-full object-cover" />
      ) : (
        <Store className="size-5" aria-hidden="true" />
      )}
    </span>
  )
}

function MessageBubble({ message, mine, senderName }: { message: ChatMessage; mine: boolean; senderName: string }) {
  return (
    <div className={`flex flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-md rounded-2xl px-4 py-3 text-sm shadow-sm ${
          mine ? 'bg-primary text-white' : 'border border-line bg-white text-ink'
        }`}
      >
        <p className="whitespace-pre-line break-words">{message.body}</p>
      </div>
      <span className="px-1 text-xs tabular-nums text-muted">
        {mine ? formatClock(message.createdAt) : `${senderName} · ${formatClock(message.createdAt)}`}
      </span>
    </div>
  )
}

export default function CustomerChatPage() {
  const session = getCustomerSession()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()

  const shopSlug = searchParams.get('toko')
  const productId = searchParams.get('produk')
  const activeId = searchParams.get('percakapan')

  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const conversationsQuery = useQuery({
    queryKey: ['customer-chat-conversations'],
    queryFn: customerChatApi.conversations,
    enabled: Boolean(session),
    refetchInterval: 5000,
  })

  const startQuery = useQuery({
    queryKey: ['customer-chat-start', shopSlug],
    queryFn: () => customerChatApi.start(shopSlug as string),
    enabled: Boolean(session && shopSlug),
    retry: false,
    refetchOnWindowFocus: false,
  })

  const messagesQuery = useQuery({
    queryKey: ['customer-chat-messages', activeId],
    queryFn: () => customerChatApi.messages(activeId as string),
    enabled: Boolean(session && activeId),
    refetchInterval: 4000,
  })

  const conversations = conversationsQuery.data
  const messages = messagesQuery.data?.messages
  const activeConversation = useMemo(() => {
    if (!activeId || !conversations) return null
    return conversations.find((conversation) => conversation.id === activeId) ?? null
  }, [conversations, activeId])
  const activeShop =
    messagesQuery.data?.conversation.shop ?? activeConversation?.shop ?? startQuery.data?.shop ?? null

  const detailSlug = shopSlug ?? activeShop?.slug ?? null
  const shopDetailQuery = useQuery({
    queryKey: ['public-shop', detailSlug],
    queryFn: () => publicShopsApi.detail(detailSlug as string),
    enabled: Boolean(detailSlug),
  })
  const productContext = useMemo(() => {
    if (!productId || !shopDetailQuery.data) return null
    return shopDetailQuery.data.products.find((item) => item.id === productId) ?? null
  }, [productId, shopDetailQuery.data])

  const filteredConversations = useMemo(() => {
    const list = conversations ?? []
    const keyword = search.trim().toLowerCase()
    if (!keyword) return list
    return list.filter((conversation) => conversation.shop.name.toLowerCase().includes(keyword))
  }, [conversations, search])

  const messageGroups = useMemo(() => {
    const groups: { label: string; messages: ChatMessage[] }[] = []
    for (const message of messages ?? []) {
      const label = formatDatePill(message.createdAt)
      const last = groups[groups.length - 1]
      if (last && last.label === label) last.messages.push(message)
      else groups.push({ label, messages: [message] })
    }
    return groups
  }, [messages])

  const unreadTotal = conversations?.reduce((total, conversation) => total + conversation.unreadCount, 0) ?? 0
  const shopLinkSlug = activeShop?.slug ?? shopSlug
  const shopName = activeShop?.name ?? shopDetailQuery.data?.name ?? 'Toko'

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
    if (!shopSlug || !startQuery.data) return
    const conversationId = startQuery.data.id
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('percakapan', conversationId)
        return next
      },
      { replace: true },
    )
    void queryClient.invalidateQueries({ queryKey: ['customer-chat-conversations'] })
  }, [shopSlug, startQuery.data, setSearchParams, queryClient])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages?.length, activeId])

  function selectConversation(id: string) {
    setDraft('')
    setSendError(null)
    setSearchParams({ percakapan: id })
  }

  function clearActiveConversation() {
    setDraft('')
    setSendError(null)
    setSearchParams({})
  }

  async function handleSend(bodyOverride?: string) {
    const body = (bodyOverride ?? draft).trim()
    if (!body || !activeId || sending) return
    setSending(true)
    setSendError(null)
    try {
      await customerChatApi.send(activeId, body)
      setDraft('')
      await queryClient.invalidateQueries({ queryKey: ['customer-chat-messages', activeId] })
      await queryClient.invalidateQueries({ queryKey: ['customer-chat-conversations'] })
    } catch {
      setSendError('Pesan gagal dikirim. Coba lagi.')
    } finally {
      setSending(false)
    }
  }

  if (!session) {
    const next = `/pelanggan/chat${location.search}`
    return <Navigate to={`/masuk?next=${encodeURIComponent(next)}`} replace />
  }

  const startError = startQuery.isError
    ? 'Tidak bisa memulai chat dengan toko ini. Toko mungkin sedang tidak aktif.'
    : activeId && !activeShop && messagesQuery.isError
      ? 'Percakapan tidak ditemukan atau tidak dapat diakses.'
      : null

  const backTarget = productContext && shopLinkSlug
    ? `/toko/${shopLinkSlug}/produk/${productContext.id}`
    : shopLinkSlug
      ? `/toko/${shopLinkSlug}`
      : '/'
  const backLabel = productContext
    ? 'Kembali ke produk'
    : shopLinkSlug
      ? 'Kembali ke toko'
      : 'Kembali ke beranda'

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
              aria-label={`Buka keranjang${cartCount > 0 ? `, ${cartCount} item` : ''}`}
              className="relative inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span aria-hidden="true" className="absolute -right-1 -top-1 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-green-700 px-1 text-xs font-semibold tabular-nums text-white">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            </Link>
            <NotificationBell />
            <CustomerProfileBox />
          </nav>
        </div>
      </header>

      <main className="relative w-full flex-1 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60">
            <defs>
              <pattern id="chat-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.5" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#chat-dot-grid)" />
          </svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-14 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6 md:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
              <Link to="/" className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Beranda</Link>
              <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
              {shopLinkSlug ? (
                <>
                  <Link to={`/toko/${shopLinkSlug}`} className="rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    {shopName}
                  </Link>
                  <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
                </>
              ) : null}
              {productContext && shopLinkSlug ? (
                <>
                  <Link to={`/toko/${shopLinkSlug}/produk/${productContext.id}`} className="max-w-[220px] truncate rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    {productContext.name}
                  </Link>
                  <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
                </>
              ) : null}
              <span className="font-semibold text-ink" aria-current="page">Chat Toko</span>
            </nav>

            <Link to={backTarget} className={`${secondaryBtn} self-start sm:self-auto`}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              {backLabel}
            </Link>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="text-balance text-2xl font-bold text-ink">Chat dengan pemilik UMKM</h1>
            <p className="max-w-prose text-sm text-slate-600">
              Tanyakan ketersediaan stok, varian sajian, atau waktu pengambilan langsung kepada pemilik toko sebelum memesan.
            </p>
          </div>

          <section aria-label="Ruang obrolan pelanggan dan toko" className="relative">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden translate-x-2.5 translate-y-2.5 rounded-2xl border border-primary/15 bg-primary-soft/65 sm:block" />

            <div className="relative flex h-[calc(100dvh-240px)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:h-[680px]">
              <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
                <aside className={`${activeId ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col border-r border-line bg-white lg:col-span-4`}>
                  <div className="flex shrink-0 flex-col gap-3 border-b border-line p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                          <MessageCircle className="size-5" aria-hidden="true" />
                        </span>
                        <h2 className="text-sm font-semibold text-ink">Obrolan toko</h2>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary">
                        {conversations?.length ?? 0} toko
                      </span>
                    </div>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                      <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Cari nama toko..."
                        aria-label="Cari obrolan toko"
                        className="min-h-[44px] w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
                      />
                    </div>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {conversationsQuery.isPending ? (
                      <div className="flex flex-col gap-2 p-3" role="status" aria-live="polite">
                        <span className="sr-only">Memuat percakapan</span>
                        {[0, 1, 2].map((index) => (
                          <div key={index} className="flex items-center gap-3 rounded-xl p-3">
                            <div className="size-12 animate-pulse rounded-lg bg-slate-200" />
                            <div className="flex flex-1 flex-col gap-2">
                              <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200" />
                              <div className="h-2.5 w-full animate-pulse rounded bg-slate-100" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : conversationsQuery.isError ? (
                      <div className="flex flex-col items-center gap-2 p-6 text-center">
                        <AlertCircle className="size-6 text-muted" aria-hidden="true" />
                        <p className="text-xs text-muted">Gagal memuat percakapan.</p>
                        <button type="button" onClick={() => conversationsQuery.refetch()} className={secondaryBtn}>
                          <RotateCcw className="size-4" aria-hidden="true" /> Coba lagi
                        </button>
                      </div>
                    ) : conversations && conversations.length === 0 ? (
                      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                        <span className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-muted">
                          <MessageCircle className="size-6" aria-hidden="true" />
                        </span>
                        <p className="text-sm font-semibold text-ink">Belum ada obrolan</p>
                        <p className="text-xs text-muted">
                          Buka halaman produk lalu tekan tombol Chat untuk mulai bertanya ke pemilik UMKM.
                        </p>
                      </div>
                    ) : filteredConversations.length === 0 ? (
                      <div className="px-6 py-10 text-center">
                        <p className="text-sm font-semibold text-ink">Toko tidak ditemukan</p>
                        <p className="mt-1 text-xs text-muted">Coba kata kunci lain.</p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-line">
                        {filteredConversations.map((conversation) => {
                          const isActive = conversation.id === activeId
                          return (
                            <li key={conversation.id}>
                              <button
                                type="button"
                                onClick={() => selectConversation(conversation.id)}
                                aria-current={isActive ? 'true' : undefined}
                                className={`flex w-full items-start gap-3 p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                                  isActive ? 'bg-primary-soft/45' : 'bg-white hover:bg-slate-50'
                                }`}
                              >
                                <ShopAvatar shop={conversation.shop} className="size-12" />
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-baseline justify-between gap-2">
                                    <span className="truncate text-sm font-semibold text-ink">{conversation.shop.name}</span>
                                    <span className="shrink-0 text-xs tabular-nums text-muted">
                                      {formatConversationTime(conversation.lastMessageAt)}
                                    </span>
                                  </span>
                                  <span className="mt-1 flex items-center justify-between gap-2">
                                    <span className={`line-clamp-1 text-xs ${conversation.unreadCount > 0 ? 'font-semibold text-ink' : 'text-muted'}`}>
                                      {conversation.lastMessage
                                        ? `${conversation.lastMessage.senderId === session.userId ? 'Anda: ' : ''}${conversation.lastMessage.body}`
                                        : 'Mulai percakapan baru'}
                                    </span>
                                    {conversation.unreadCount > 0 && (
                                      <span className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                                        {conversation.unreadCount}
                                      </span>
                                    )}
                                  </span>
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>

                  {unreadTotal > 0 && (
                    <div className="shrink-0 border-t border-line px-4 py-3 text-xs text-muted">
                      <span className="font-semibold text-ink">{unreadTotal} pesan baru</span> dari pemilik UMKM.
                    </div>
                  )}
                </aside>

                <div className={`${activeId ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col bg-slate-50 lg:col-span-8`}>
                  {activeShop ? (
                    <>
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-4 sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                          <button
                            type="button"
                            onClick={clearActiveConversation}
                            aria-label="Kembali ke daftar chat"
                            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
                          >
                            <ArrowLeft className="size-5" aria-hidden="true" />
                          </button>
                          <ShopAvatar shop={activeShop} className="size-11" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate text-base font-semibold text-ink">{activeShop.name}</h2>
                              {activeShop.status === 'aktif' && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
                                  <CheckCircle2 className="size-3" aria-hidden="true" />
                                  Aktif
                                </span>
                              )}
                            </div>
                            <p className="line-clamp-1 text-xs text-muted">
                              {activeShop.address || 'Pemilik UMKM Ratis'}
                            </p>
                          </div>
                        </div>

                        <Link to={`/toko/${activeShop.slug}`} className={`${secondaryBtn} shrink-0`}>
                          Lihat toko
                        </Link>
                      </div>

                      {productContext && (
                        <div className="flex shrink-0 flex-col gap-3 border-b border-line bg-primary-soft/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={resolveImageUrl(productContext.imageUrl ?? null) ?? PRODUCT_PLACEHOLDER}
                              alt={productContext.name}
                              onError={(event) => {
                                const image = event.currentTarget
                                if (image.src.endsWith(PRODUCT_PLACEHOLDER)) return
                                image.src = PRODUCT_PLACEHOLDER
                              }}
                              className="size-12 shrink-0 rounded-lg border border-line bg-white object-cover"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-primary">Membahas produk</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-semibold text-ink">{productContext.name}</span>
                                <span className="text-sm font-semibold tabular-nums text-primary">{formatRupiah(productContext.price)}</span>
                              </div>
                            </div>
                          </div>
                          <Link
                            to={`/toko/${activeShop.slug}/produk/${productContext.id}`}
                            className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-line bg-white px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Lihat produk
                          </Link>
                        </div>
                      )}

                      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-slate-50 p-4 sm:p-5">
                        {messagesQuery.isPending ? (
                          <div className="flex h-full items-center justify-center gap-2 text-xs text-muted" role="status">
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Memuat pesan
                          </div>
                        ) : messagesQuery.isError ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                            <AlertCircle className="size-6 text-muted" aria-hidden="true" />
                            <p className="text-xs text-muted">Gagal memuat pesan.</p>
                            <button type="button" onClick={() => messagesQuery.refetch()} className={secondaryBtn}>
                              <RotateCcw className="size-4" aria-hidden="true" /> Coba lagi
                            </button>
                          </div>
                        ) : messageGroups.length === 0 ? (
                          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                            <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                              <MessageCircle className="size-6" aria-hidden="true" />
                            </span>
                            <p className="text-sm font-semibold text-ink">Mulai percakapan</p>
                            <p className="max-w-xs text-xs text-muted">
                              Tanyakan stok, varian, atau detail produk langsung ke pemilik {activeShop.name}.
                            </p>
                          </div>
                        ) : (
                          messageGroups.map((group) => (
                            <div key={group.label} className="flex flex-col gap-3">
                              <div className="flex justify-center">
                                <span className="rounded-full border border-line bg-white px-3 py-1 text-xs text-muted">
                                  {group.label}
                                </span>
                              </div>
                              {group.messages.map((message) => (
                                <MessageBubble
                                  key={message.id}
                                  message={message}
                                  mine={message.senderId === session.userId}
                                  senderName={activeShop.name}
                                />
                              ))}
                            </div>
                          ))
                        )}
                      </div>

                      <div className="shrink-0 border-t border-line bg-white p-4">
                        <div role="group" aria-label="Pertanyaan cepat" className="flex flex-wrap items-center gap-2">
                          {QUICK_REPLIES.map((question) => (
                            <button
                              key={question}
                              type="button"
                              onClick={() => void handleSend(question)}
                              disabled={sending}
                              className="inline-flex min-h-[36px] items-center rounded-full border border-line bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {question}
                            </button>
                          ))}
                        </div>

                        {sendError && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-600" role="alert">
                            <AlertCircle className="size-3.5" aria-hidden="true" />
                            {sendError}
                          </p>
                        )}

                        <form
                          onSubmit={(event) => {
                            event.preventDefault()
                            void handleSend()
                          }}
                          className="mt-3 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={draft}
                            maxLength={MAX_MESSAGE_LENGTH}
                            onChange={(event) => setDraft(event.target.value)}
                            placeholder={`Tulis pesan ke ${activeShop.name}...`}
                            aria-label="Tulis pesan ke pemilik toko"
                            className="min-h-[44px] flex-1 rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
                          />
                          <button
                            type="submit"
                            disabled={!draft.trim() || sending}
                            className={`${primaryBtn} shrink-0`}
                          >
                            {sending ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Send className="size-4" aria-hidden="true" />
                            )}
                            Kirim
                          </button>
                        </form>

                        <div className="mt-3 flex items-center gap-1.5 text-muted">
                          <Info className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                          <span className="text-xs">Bayar langsung ke toko; Ratis tidak memproses pembayaran.</span>
                        </div>
                      </div>
                    </>
                  ) : (shopSlug && startQuery.isPending) || (activeId && !activeShop && messagesQuery.isPending) ? (
                    <div className="flex h-full items-center justify-center gap-2 text-xs text-muted" role="status">
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Membuka obrolan
                    </div>
                  ) : startError ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                      <AlertCircle className="size-8 text-muted" aria-hidden="true" />
                      <p className="text-sm font-semibold text-ink">Chat tidak tersedia</p>
                      <p className="max-w-sm text-xs text-muted">{startError}</p>
                      <Link to="/" className={secondaryBtn}>
                        <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke beranda
                      </Link>
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                      <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <MessageCircle className="size-7" aria-hidden="true" />
                      </span>
                      <div className="flex max-w-sm flex-col gap-1">
                        <p className="text-base font-semibold text-ink">Pilih obrolan toko</p>
                        <p className="text-xs text-muted">
                          Pilih toko di daftar obrolan, atau mulai chat baru dari halaman detail produk.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <CustomerFooter />
    </div>
  )
}

const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'
