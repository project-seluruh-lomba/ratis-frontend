import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Info,
  KeyRound,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Phone,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react'
import { authApi } from '../../lib/api/services'
import { clearCustomerSession, getCustomerSession } from '../../lib/customer-auth'
import { openCustomerNotifications } from '../../lib/customer-notifications'
import { CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import {
  formatSavedAddress,
  googleMapsEmbedUrl,
  googleMapsSearchUrl,
  makeId,
  readAddresses,
  saveAddresses,
  type SavedAddress,
} from '../../lib/addresses'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

const NAME_MIN = 2
const PHONE_MIN = 8

type AddressFormErrors = {
  label?: string
  detail?: string
  kelurahan?: string
  kecamatan?: string
  city?: string
  postalCode?: string
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatDate(iso?: string | null): string {
  if (!iso) return '-'
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric' }).format(d)
  } catch {
    return iso
  }
}

const orderStatus = [
  { key: 'pending', label: 'Pending', icon: Clock, tone: 'bg-amber-100 text-amber-800', href: '/pelanggan/pesanan?status=pending' },
  { key: 'diproses', label: 'Diproses', icon: Settings, tone: 'bg-blue-100 text-blue-800', href: '/pelanggan/pesanan?status=diproses' },
  { key: 'selesai', label: 'Selesai', icon: CheckCircle2, tone: 'bg-green-100 text-green-800', href: '/pelanggan/pesanan?status=selesai' },
  { key: 'dibatalkan', label: 'Dibatalkan', icon: XCircle, tone: 'bg-red-100 text-red-800', href: '/pelanggan/pesanan?status=dibatalkan' },
] as const

export default function CustomerProfilePage() {
  const navigate = useNavigate()
  const session = getCustomerSession()

  const [name, setName] = useState(session?.name ?? '')
  const [phone, setPhone] = useState(session?.phone ?? '')
  const [email, setEmail] = useState(session?.email ?? '')
  const [toast, setToast] = useState<string | null>(null)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [cartCount, setCartCount] = useState(() => getCartItemCount())
  const [addresses, setAddresses] = useState<SavedAddress[]>(() => readAddresses())
  const [addOpen, setAddOpen] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [newDetail, setNewDetail] = useState('')
  const [newKelurahan, setNewKelurahan] = useState('')
  const [newKecamatan, setNewKecamatan] = useState('')
  const [newCity, setNewCity] = useState('')
  const [newPostalCode, setNewPostalCode] = useState('')
  const [addressErrors, setAddressErrors] = useState<AddressFormErrors>({})

  const meQuery = useQuery({ queryKey: ['auth-me'], queryFn: () => authApi.me(), enabled: Boolean(session), retry: false })

  useEffect(() => {
    const me = meQuery.data
    if (!me) return
    setName(me.name ?? '')
    setPhone(me.phone ?? '')
    setEmail(me.email ?? '')
  }, [meQuery.data])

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

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (!logoutOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLogoutOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [logoutOpen])

  if (!session) return <Navigate to={`/masuk?next=${encodeURIComponent('/pelanggan/profil')}`} replace />

  const me = meQuery.data
  const isActive = me?.isActive ?? true
  const role = me?.role ?? session.role ?? 'CUSTOMER'
  const createdAt = me?.createdAt ?? null
  const displayName = name || session.name || 'Pelanggan'
  const displayEmail = email || session.email || ''
  const profileComplete = Boolean(name.trim().length >= NAME_MIN && phone.trim().length >= PHONE_MIN && displayEmail)

  function persistAddresses(next: SavedAddress[]) {
    setAddresses(next)
    saveAddresses(next)
  }

  function clearAddressError(field: keyof AddressFormErrors) {
    setAddressErrors((current) => ({ ...current, [field]: undefined }))
  }

  function resetAddressForm() {
    setNewLabel('')
    setNewDetail('')
    setNewKelurahan('')
    setNewKecamatan('')
    setNewCity('')
    setNewPostalCode('')
    setAddressErrors({})
  }

  function addAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const label = newLabel.trim()
    const detail = newDetail.trim()
    const kelurahan = newKelurahan.trim()
    const kecamatan = newKecamatan.trim()
    const city = newCity.trim()
    const postalCode = newPostalCode.trim()

    const errors: AddressFormErrors = {}
    if (!label) errors.label = 'Label alamat wajib diisi.'
    if (!detail) errors.detail = 'Alamat jalan & nomor rumah wajib diisi.'
    if (!kelurahan) errors.kelurahan = 'Kelurahan/desa wajib diisi.'
    if (!kecamatan) errors.kecamatan = 'Kecamatan wajib diisi.'
    if (!city) errors.city = 'Kota/kabupaten wajib diisi.'
    if (!/^\d{5}$/.test(postalCode)) errors.postalCode = 'Kode pos harus 5 digit angka.'
    setAddressErrors(errors)
    if (Object.keys(errors).length > 0) return

    const isDefault = addresses.length === 0
    persistAddresses([
      ...addresses,
      { id: makeId(), label, detail, kelurahan, kecamatan, city, postalCode, isDefault },
    ])
    resetAddressForm()
    setAddOpen(false)
    setToast(`Alamat "${label}" berhasil ditambahkan.`)
  }

  function removeAddress(id: string) {
    const next = addresses.filter((a) => a.id !== id)
    if (next.length > 0 && !next.some((a) => a.isDefault)) next[0] = { ...next[0], isDefault: true }
    persistAddresses(next)
    setToast('Alamat tersimpan dihapus.')
  }

  function setDefaultAddress(id: string) {
    persistAddresses(addresses.map((a) => ({ ...a, isDefault: a.id === id })))
  }

  function handleLogout() {
    clearCustomerSession()
    setLogoutOpen(false)
    navigate('/masuk', { replace: true })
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
            <CustomerProfileBox key={displayName} />
          </nav>
        </div>
      </header>

      {toast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-20 z-40 flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 shadow-lg">
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700"><Check className="size-3.5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold text-ink">{toast}</span>
        </div>
      )}

      <main className="relative flex-1 w-full overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60"><defs><pattern id="profile-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#profile-dot-grid)" /></svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-14 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 size-80 rounded-full bg-primary-soft/35" />

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-8 px-5 py-6 md:px-8">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
                <Link to="/" className="inline-flex items-center gap-1 rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ArrowLeft className="size-4" aria-hidden="true" /> Beranda</Link>
                <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                <span className="font-semibold text-ink" aria-current="page">Profil Saya</span>
              </nav>
              <span className="inline-flex items-center gap-1 self-start rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary sm:self-auto"><ShieldCheck className="size-3.5" aria-hidden="true" /> Akun pelanggan aktif</span>
            </div>
            <div className="flex flex-col gap-1"><h1 className="text-balance text-2xl font-bold text-ink">Profil saya</h1><p className="max-w-prose text-pretty text-sm text-slate-600">Kelola data akun pelanggan, alamat pengantaran tersimpan, serta akses cepat ke riwayat pesanan dan notifikasi Anda.</p></div>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-5">
              <section aria-labelledby="identity-heading" className="relative">
                <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2.5 translate-y-2.5 rounded-2xl border border-primary/15 bg-primary-soft/75 sm:block" />
                <div className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <div aria-hidden="true" className="relative h-28 overflow-hidden border-b border-line bg-primary-soft/70">
                    <svg className="absolute inset-0 size-full text-primary/20"><defs><pattern id="card-banner-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.25" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#card-banner-dots)" /></svg>
                    <span className="absolute -left-8 -top-10 size-36 rounded-full bg-primary/15" />
                    <span className="absolute -bottom-14 right-6 size-44 rounded-full border border-primary/20 bg-white/75" />
                    <span className="absolute right-8 top-4 size-8 rotate-12 rounded-lg border-2 border-primary/25" />
                  </div>
                  <div className="flex flex-col gap-4 px-6 pb-6">
                    <div className="relative z-10 -mt-10 flex items-end justify-between gap-3">
                      <span className="inline-flex size-20 shrink-0 items-center justify-center rounded-full border-4 border-white bg-primary text-2xl font-bold text-white shadow-sm">{initials(displayName)}</span>
                      <div className="flex flex-wrap items-center gap-1 pb-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"><User className="size-3.5" aria-hidden="true" /> Pelanggan</span>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`} role="status"><CheckCircle2 className="size-3.5" aria-hidden="true" />{isActive ? 'Aktif' : 'Nonaktif'}</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1"><h2 id="identity-heading" className="text-lg font-semibold text-ink">{displayName}</h2><span className="text-xs text-muted">{displayEmail}</span></div>

                    <div className="grid grid-cols-1 gap-2">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-slate-50 p-3"><span className="inline-flex items-center gap-1 text-xs text-muted"><Phone className="size-4 text-primary" aria-hidden="true" /> Nomor HP</span><span className="text-xs font-semibold tabular-nums text-ink">{phone || '-'}</span></div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-slate-50 p-3"><span className="inline-flex items-center gap-1 text-xs text-muted"><ShieldCheck className="size-4 text-primary" aria-hidden="true" /> Peran</span><span className="text-xs font-semibold text-ink">{role === 'CUSTOMER' ? 'Pelanggan (CUSTOMER)' : String(role)}</span></div>
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-slate-50 p-3"><span className="inline-flex items-center gap-1 text-xs text-muted"><Calendar className="size-4 text-primary" aria-hidden="true" /> Terdaftar sejak</span><span className="text-xs font-semibold tabular-nums text-ink">{formatDate(createdAt)}</span></div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3"><span className="text-xs text-slate-600">Alamat tersimpan</span><span className="text-lg font-bold tabular-nums text-ink">{addresses.length}</span></div>
                      <div className="flex flex-col gap-1 rounded-xl border border-line bg-slate-50 p-3"><span className="text-xs text-slate-600">Kelengkapan profil</span><span className="text-lg font-bold tabular-nums text-primary">{profileComplete ? '100%' : '50%'}</span></div>
                    </div>
                    <div className="rounded-xl border border-primary/20 bg-primary-soft/45 p-3"><div className="mb-1 flex items-center justify-between text-xs font-semibold text-ink"><span>Kelengkapan profil</span><span className="text-primary tabular-nums">{profileComplete ? '100%' : '50%'}</span></div><div className="h-2 w-full overflow-hidden rounded-full border border-line bg-white"><div className={`h-full rounded-full bg-primary ${profileComplete ? 'w-full' : 'w-1/2'}`} /></div></div>

                    <div className="flex items-start gap-2 rounded-xl border border-line bg-slate-50 p-3"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><p className="text-pretty text-xs text-slate-600">Perubahan nama atau nomor HP tidak mengubah riwayat snapshot pesanan sebelumnya.</p></div>

                    <Link to="/pelanggan/profil/ubah" className={`${primaryBtn} w-full`}><Pencil className="size-4" aria-hidden="true" /> Ubah data profil</Link>
                  </div>
                </div>
              </section>
            </div>

            <div className="flex flex-col gap-6 lg:col-span-7">
              <section aria-label="Status pesanan saya" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between gap-3"><div className="flex flex-col gap-1"><h2 className="text-lg font-semibold text-ink">Pesanan saya</h2><p className="text-xs text-muted">Pantau status transaksi Anda secara langsung.</p></div><Link to="/pelanggan/pesanan" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline">Lihat riwayat <ChevronRight className="size-4" aria-hidden="true" /></Link></div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {orderStatus.map((s) => { const Icon = s.icon; return (<Link key={s.key} to={s.href} className="flex flex-col items-center gap-1 rounded-xl border border-line bg-slate-50 p-3 text-center transition-colors hover:border-primary/40"><span className={`inline-flex size-10 items-center justify-center rounded-full ${s.tone}`}><Icon className="size-5" aria-hidden="true" /></span><span className="text-xs font-semibold text-ink">{s.label}</span></Link>) })}
                </div>
              </section>

              <section aria-label="Pintasan dan keamanan akun" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-1"><h2 className="text-lg font-semibold text-ink">Pintasan & keamanan akun</h2><p className="text-xs text-muted">Akses cepat ke pesanan, notifikasi, pembaruan kata sandi, atau keluar dari sesi aktif.</p></div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <ShortcutLink to="/pelanggan/pesanan" icon={<ShoppingBag className="size-4" aria-hidden="true" />} title="Pesanan saya" desc="Riwayat & status" />
                  <ShortcutLink onClick={openCustomerNotifications} icon={<Bell className="size-4" aria-hidden="true" />} title="Notifikasi" desc="Notifikasi in-app" />
                  <ShortcutLink to="/pelanggan/profil/password" icon={<KeyRound className="size-4" aria-hidden="true" />} title="Ganti kata sandi" desc="Perbarui keamanan kata sandi" span />
                  <ShortcutLink to="/keranjang" icon={<ShoppingCart className="size-4" aria-hidden="true" />} title="Keranjang" desc="Belanjaan tersimpan" />
                </div>
                <div className="flex items-center justify-end border-t border-line pt-3"><button type="button" onClick={() => setLogoutOpen(true)} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"><LogOut className="size-4" aria-hidden="true" /> Keluar dari akun</button></div>
              </section>

              <section aria-labelledby="saved-addresses-heading" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div className="flex flex-col gap-1"><h2 id="saved-addresses-heading" className="text-lg font-semibold text-ink">Alamat tersimpan</h2><p className="text-xs text-muted">Lengkapi alamat hingga kode pos agar titik lokasi tampil di Google Maps dan memudahkan checkout.</p></div><button type="button" onClick={() => setAddOpen((o) => !o)} className={`${secondaryBtn} shrink-0`}><Plus className="size-4" aria-hidden="true" /> Tambah alamat</button></div>
                {addOpen && (
                  <form onSubmit={addAddress} noValidate className="flex flex-col gap-3 rounded-xl border border-line bg-slate-50 p-4">
                    <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary-soft/45 p-3">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <p className="text-pretty text-xs text-slate-600">Isi alamat selengkap mungkin hingga kode pos agar titik lokasi tampil tepat di Google Maps.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="new-addr-label" className="text-xs font-semibold text-ink">Label alamat</label>
                        <input id="new-addr-label" type="text" value={newLabel} onChange={(e) => { setNewLabel(e.target.value); clearAddressError('label') }} placeholder="Contoh: Rumah Orang Tua" className={addressInputClass(Boolean(addressErrors.label))} />
                        {addressErrors.label && <p className="text-xs text-red-600">{addressErrors.label}</p>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="new-addr-postal" className="text-xs font-semibold text-ink">Kode pos</label>
                        <input id="new-addr-postal" type="text" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={newPostalCode} onChange={(e) => { setNewPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5)); clearAddressError('postalCode') }} placeholder="Contoh: 40123" className={`${addressInputClass(Boolean(addressErrors.postalCode))} tabular-nums`} />
                        {addressErrors.postalCode && <p className="text-xs text-red-600">{addressErrors.postalCode}</p>}
                      </div>
                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <label htmlFor="new-addr-detail" className="text-xs font-semibold text-ink">Alamat lengkap (jalan, nomor rumah, RT/RW)</label>
                        <input id="new-addr-detail" type="text" value={newDetail} onChange={(e) => { setNewDetail(e.target.value); clearAddressError('detail') }} placeholder="Contoh: Jl. Melati No. 14, RT 03/RW 05" className={addressInputClass(Boolean(addressErrors.detail))} />
                        {addressErrors.detail && <p className="text-xs text-red-600">{addressErrors.detail}</p>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="new-addr-kelurahan" className="text-xs font-semibold text-ink">Kelurahan/Desa</label>
                        <input id="new-addr-kelurahan" type="text" value={newKelurahan} onChange={(e) => { setNewKelurahan(e.target.value); clearAddressError('kelurahan') }} placeholder="Contoh: Sukajadi" className={addressInputClass(Boolean(addressErrors.kelurahan))} />
                        {addressErrors.kelurahan && <p className="text-xs text-red-600">{addressErrors.kelurahan}</p>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="new-addr-kecamatan" className="text-xs font-semibold text-ink">Kecamatan</label>
                        <input id="new-addr-kecamatan" type="text" value={newKecamatan} onChange={(e) => { setNewKecamatan(e.target.value); clearAddressError('kecamatan') }} placeholder="Contoh: Sukajadi" className={addressInputClass(Boolean(addressErrors.kecamatan))} />
                        {addressErrors.kecamatan && <p className="text-xs text-red-600">{addressErrors.kecamatan}</p>}
                      </div>
                      <div className="flex flex-col gap-1 sm:col-span-2">
                        <label htmlFor="new-addr-city" className="text-xs font-semibold text-ink">Kota/Kabupaten</label>
                        <input id="new-addr-city" type="text" value={newCity} onChange={(e) => { setNewCity(e.target.value); clearAddressError('city') }} placeholder="Contoh: Kota Bandung" className={addressInputClass(Boolean(addressErrors.city))} />
                        {addressErrors.city && <p className="text-xs text-red-600">{addressErrors.city}</p>}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => { resetAddressForm(); setAddOpen(false) }} className={secondaryBtn}>Batal</button>
                      <button type="submit" className={primaryBtn}><Check className="size-4" aria-hidden="true" /> Simpan alamat</button>
                    </div>
                  </form>
                )}
                <div className="flex flex-col gap-3">
                  {addresses.length === 0 ? (<p className="rounded-xl border border-dashed border-line bg-slate-50 p-4 text-center text-xs text-muted">Belum ada alamat tersimpan. Tambah alamat untuk memudahkan checkout.</p>) : (addresses.map((a) => {
                    const fullAddress = formatSavedAddress(a)
                    return (
                      <article key={a.id} className={`flex flex-col gap-3 rounded-xl border p-4 ${a.isDefault ? 'border-primary/30 bg-primary-soft/35' : 'border-line bg-slate-50'}`}>
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="flex items-start gap-3">
                            <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${a.isDefault ? 'bg-primary-soft text-primary' : 'bg-white text-slate-500'}`}><MapPin className="size-5" aria-hidden="true" /></span>
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-ink">{a.label}</h3>
                                {a.isDefault && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">Utama</span>}
                                {a.postalCode && <span className="rounded-full border border-line bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">Kode pos {a.postalCode}</span>}
                              </div>
                              <p className="text-pretty text-xs text-slate-600">{fullAddress}</p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">{!a.isDefault && <button type="button" onClick={() => setDefaultAddress(a.id)} className={secondaryBtn}>Jadikan utama</button>}<button type="button" onClick={() => removeAddress(a.id)} aria-label={`Hapus alamat ${a.label}`} className="inline-flex size-[44px] items-center justify-center rounded-lg border border-line bg-white text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"><Trash2 className="size-4" aria-hidden="true" /></button></div>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
                          <iframe title={`Peta alamat ${a.label}`} src={googleMapsEmbedUrl(fullAddress)} className="h-48 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-xs text-muted"><MapPin className="size-3.5 text-primary" aria-hidden="true" /> Pratinjau Google Maps</span>
                          <a href={googleMapsSearchUrl(fullAddress)} target="_blank" rel="noreferrer" className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><ExternalLink className="size-3.5" aria-hidden="true" /> Buka di Google Maps</a>
                        </div>
                      </article>
                    )
                  }))}
                </div>
              </section>

              <section aria-labelledby="profile-notes" className="flex flex-col gap-3 rounded-2xl border border-line bg-primary-soft p-6">
                <h2 id="profile-notes" className="text-sm font-semibold text-ink">Catatan akun</h2>
                <ul className="flex flex-col gap-2 text-xs text-slate-600">
                  <li className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />Email read-only; role CUSTOMER; tidak bisa ubah role/status/toko.</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />Keranjang lokal ratis_cart_v1 tidak dihapus saat logout.</li>
                  <li className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />Pembayaran langsung ke toko; Ratis tidak memproses pembayaran.</li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      </main>

      <CustomerFooter />

      {logoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm animate-fade-in motion-reduce:animate-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          aria-describedby="logout-modal-desc"
          onClick={() => setLogoutOpen(false)}
        >
          <div
            className="relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl shadow-ink/20 animate-modal-in motion-reduce:animate-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <svg className="absolute inset-0 size-full text-primary/10">
                <defs>
                  <pattern id="logout-dot-grid" width="18" height="18" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.25" fill="currentColor" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#logout-dot-grid)" />
              </svg>
              <span className="absolute -right-14 -top-16 size-48 rounded-full bg-rose-100/80 blur-2xl" />
              <span className="absolute -left-16 top-1/3 size-40 rounded-full bg-primary-soft/70 blur-2xl" />
              <span className="absolute -bottom-20 left-1/2 size-48 -translate-x-1/2 rounded-full bg-amber-100/50 blur-3xl" />
            </div>

            <button
              type="button"
              onClick={() => setLogoutOpen(false)}
              aria-label="Tutup dialog keluar akun"
              className="absolute right-3.5 top-3.5 z-20 inline-flex size-10 items-center justify-center rounded-full border border-line bg-white/80 text-slate-500 backdrop-blur transition-colors hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="size-4" aria-hidden="true" />
            </button>

            <div className="relative flex flex-col items-center gap-4 px-6 pb-6 pt-9 text-center sm:px-8">
              <div className="relative mt-1">
                <span aria-hidden="true" className="absolute -inset-7 rounded-full border border-rose-200/60" />
                <span aria-hidden="true" className="absolute -inset-4 rounded-full border border-rose-200/80" />
                <span className="relative inline-flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-600/25">
                  <LogOut className="size-7" aria-hidden="true" />
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <h2 id="logout-modal-title" className="text-xl font-bold text-ink">Keluar dari akun?</h2>
                <p id="logout-modal-desc" className="mx-auto max-w-xs text-pretty text-sm text-slate-600">Sesi Anda akan diakhiri. Anda dapat masuk kembali kapan saja dengan akun yang sama.</p>
              </div>

              <div className="flex w-full items-center gap-3 rounded-2xl border border-line bg-slate-50/90 p-3 text-left">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-hover text-sm font-bold text-white">{initials(displayName)}</span>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold text-ink">{displayName}</span>
                  <span className="truncate text-xs text-muted">{displayEmail || phone || 'Akun pelanggan'}</span>
                </div>
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-800"><span className="size-1.5 rounded-full bg-green-600" aria-hidden="true" /> Aktif</span>
              </div>

              <div className="flex w-full items-start gap-2.5 rounded-2xl border border-primary/15 bg-primary-soft/40 p-3 text-left">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary"><ShoppingCart className="size-4" aria-hidden="true" /></span>
                <p className="text-pretty text-xs leading-relaxed text-slate-600"><span className="font-semibold text-ink">Keranjang tetap aman.</span> Belanjaan lokal di perangkat ini tidak akan dihapus saat Anda keluar.</p>
              </div>

              <div className="flex w-full flex-col-reverse gap-2 sm:flex-row">
                <button type="button" onClick={() => setLogoutOpen(false)} autoFocus className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Tetap di sini</button>
                <button type="button" onClick={handleLogout} className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/20 transition hover:from-rose-500 hover:to-red-500 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 active:scale-[0.98]"><LogOut className="size-4" aria-hidden="true" /> Ya, keluar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ShortcutLink({ to, onClick, icon, title, desc, span = false }: { to?: string; onClick?: () => void; icon: React.ReactNode; title: string; desc: string; span?: boolean }) {
  const className = `flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-slate-50 p-3 text-left transition-colors hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${span ? 'sm:col-span-2' : ''}`
  const content = (
    <>
      <div className="flex items-center gap-3"><span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-primary">{icon}</span><div className="flex flex-col"><span className="text-sm font-semibold text-ink">{title}</span><span className="text-xs text-slate-600">{desc}</span></div></div>
      <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
    </>
  )
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {content}
      </button>
    )
  }
  return (
    <Link to={to ?? '/'} className={className}>
      {content}
    </Link>
  )
}

const primaryBtn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn = 'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

function addressInputClass(hasError: boolean) {
  return `min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${hasError ? 'border-red-400' : 'border-line bg-white focus:border-primary'}`
}
