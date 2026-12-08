import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
} from 'lucide-react'
import { ownerApi } from '../../lib/api/services'
import type { ChatMessage, OwnerChatConversation } from '../../lib/api/types'

const MAX_MESSAGE_LENGTH = 1000

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'P'
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function formatDateLabel(iso: string): string {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (sameDay(date, today)) return 'Hari ini'
  if (sameDay(date, yesterday)) return 'Kemarin'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

function formatConversationTime(iso: string): string {
  const date = new Date(iso)
  if (sameDay(date, new Date())) return formatTime(iso)
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(date)
}

function CustomerAvatar({ conversation, className = '' }: { conversation: OwnerChatConversation; className?: string }) {
  return (
    <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[#d8f5ec] text-xs font-bold text-primary ${className}`}>
      {getInitials(conversation.customer.name)}
    </span>
  )
}

function MessageBubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%] ${
          mine
            ? 'rounded-br-md bg-primary text-white'
            : 'rounded-bl-md border border-line bg-white text-ink'
        }`}
      >
        <p className="whitespace-pre-line break-words">{message.body}</p>
        <p className={`mt-1 text-right text-[10px] tabular-nums ${mine ? 'text-white/70' : 'text-muted'}`}>
          {formatTime(message.createdAt)}
        </p>
      </div>
    </div>
  )
}

export default function OwnerChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const activeId = searchParams.get('percakapan')

  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const conversationsQuery = useQuery({
    queryKey: ['owner-chat-conversations'],
    queryFn: ownerApi.chatConversations,
    refetchInterval: 5000,
  })

  const messagesQuery = useQuery({
    queryKey: ['owner-chat-messages', activeId],
    queryFn: () => ownerApi.chatMessages(activeId as string),
    enabled: Boolean(activeId),
    refetchInterval: 4000,
  })

  const conversations = conversationsQuery.data
  const conversationList = conversations ?? []
  const messages = messagesQuery.data?.messages
  const messageList = messages ?? []
  const activeConversation = useMemo(() => {
    if (!activeId || !conversations) return null
    return conversations.find((conversation) => conversation.id === activeId) ?? null
  }, [conversations, activeId])
  const activeCustomer =
    messagesQuery.data?.conversation.customer ?? activeConversation?.customer ?? null

  useEffect(() => {
    setDraft('')
    setSendError(null)
  }, [activeId])

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messageList.length, activeId])

  function selectConversation(id: string) {
    setSearchParams({ percakapan: id })
  }

  function clearActiveConversation() {
    setSearchParams({})
  }

  async function handleSend() {
    const body = draft.trim()
    if (!body || !activeId || sending) return
    setSending(true)
    setSendError(null)
    try {
      await ownerApi.sendChatMessage(activeId, body)
      setDraft('')
      await queryClient.invalidateQueries({ queryKey: ['owner-chat-messages', activeId] })
      await queryClient.invalidateQueries({ queryKey: ['owner-chat-conversations'] })
    } catch {
      setSendError('Pesan gagal dikirim. Coba lagi.')
    } finally {
      setSending(false)
    }
  }

  const messageGroups = useMemo(() => {
    const groups: { label: string; messages: ChatMessage[] }[] = []
    for (const message of messages ?? []) {
      const label = formatDateLabel(message.createdAt)
      const last = groups[groups.length - 1]
      if (last && last.label === label) last.messages.push(message)
      else groups.push({ label, messages: [message] })
    }
    return groups
  }, [messages])

  const unreadTotal = conversationList.reduce((total, conversation) => total + conversation.unreadCount, 0)

  return (
    <div className="flex h-[calc(100dvh-170px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:h-[calc(100dvh-150px)]">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <MessageCircle className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col">
          <h1 className="text-sm font-bold text-ink">Pesan Pelanggan</h1>
          <p className="text-[11px] text-muted">Balas pertanyaan pelanggan langsung dari sini</p>
        </div>
        {unreadTotal > 0 && (
          <span className="ml-auto inline-flex min-w-[22px] items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
            {unreadTotal}
          </span>
        )}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[320px_1fr]">
        <aside className={`${activeId ? 'hidden md:flex' : 'flex'} min-h-0 flex-col border-r border-line`}>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversationsQuery.isPending ? (
              <div className="flex flex-col gap-2 p-3" role="status" aria-live="polite">
                <span className="sr-only">Memuat percakapan</span>
                {[0, 1, 2].map((index) => (
                  <div key={index} className="flex items-center gap-3 rounded-xl p-3">
                    <div className="size-11 animate-pulse rounded-full bg-slate-200" />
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
            ) : conversationList.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-slate-100 text-muted">
                  <MessageCircle className="size-6" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-ink">Belum ada pesan</p>
                <p className="text-xs text-muted">
                  Pesan dari pelanggan akan muncul di sini saat mereka memulai chat dari halaman produk toko Anda.
                </p>
              </div>
            ) : (
              <ul className="p-2">
                {conversationList.map((conversation) => {
                  const isActive = conversation.id === activeId
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => selectConversation(conversation.id)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isActive ? 'bg-[#d8f5ec]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <CustomerAvatar conversation={conversation} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-ink">{conversation.customer.name}</span>
                            <span className="shrink-0 text-[10px] tabular-nums text-muted">
                              {formatConversationTime(conversation.lastMessageAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className={`truncate text-xs ${conversation.unreadCount > 0 ? 'font-semibold text-ink' : 'text-muted'}`}>
                              {conversation.lastMessage
                                ? `${conversation.lastMessage.senderId === conversation.customer.id ? '' : 'Anda: '}${conversation.lastMessage.body}`
                                : 'Belum ada pesan'}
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
        </aside>

        <section className={`${activeId ? 'flex' : 'hidden md:flex'} min-h-0 flex-col`} aria-label="Ruang chat">
          {activeCustomer ? (
            <>
              <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4">
                <button
                  type="button"
                  onClick={clearActiveConversation}
                  aria-label="Kembali ke daftar chat"
                  className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
                >
                  <ArrowLeft className="size-5" aria-hidden="true" />
                </button>
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#d8f5ec] text-xs font-bold text-primary">
                  {getInitials(activeCustomer.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-ink">{activeCustomer.name}</h2>
                  <p className="truncate text-[11px] text-muted">{activeCustomer.phone || activeCustomer.email}</p>
                </div>
              </div>

              <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-4 py-4">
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
                ) : messageList.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                    <span className="inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <MessageCircle className="size-6" aria-hidden="true" />
                    </span>
                    <p className="text-sm font-semibold text-ink">Belum ada pesan</p>
                    <p className="max-w-xs text-xs text-muted">
                      Sapa {activeCustomer.name} dan bantu jawab pertanyaan mereka seputar produk toko.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {messageGroups.map((group) => (
                      <div key={group.label} className="flex flex-col gap-2">
                        <div className="flex items-center justify-center py-1">
                          <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-muted shadow-sm">
                            {group.label}
                          </span>
                        </div>
                        {group.messages.map((message) => (
                          <MessageBubble
                            key={message.id}
                            message={message}
                            mine={message.senderId !== activeCustomer.id}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  void handleSend()
                }}
                className="shrink-0 border-t border-line bg-white p-3"
              >
                {sendError && (
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-red-600" role="alert">
                    <AlertCircle className="size-3.5" aria-hidden="true" />
                    {sendError}
                  </p>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value.slice(0, MAX_MESSAGE_LENGTH))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        void handleSend()
                      }
                    }}
                    rows={1}
                    placeholder={`Balas ${activeCustomer.name}...`}
                    aria-label="Tulis pesan"
                    className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    aria-label="Kirim pesan"
                    className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-xl bg-primary text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Send className="size-5" aria-hidden="true" />}
                  </button>
                </div>
                <p className="mt-1.5 text-right text-[10px] tabular-nums text-muted">
                  {draft.length}/{MAX_MESSAGE_LENGTH}
                </p>
              </form>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
                <MessageCircle className="size-7" aria-hidden="true" />
              </span>
              <div className="flex max-w-sm flex-col gap-1">
                <p className="text-base font-semibold text-ink">Pilih percakapan</p>
                <p className="text-xs text-muted">
                  Pilih pelanggan di daftar chat untuk melihat dan membalas pesan mereka.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

const secondaryBtn =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
