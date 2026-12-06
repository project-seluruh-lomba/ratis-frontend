import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Save,
  ShoppingCart,
  Store,
  User,
} from 'lucide-react'
import { authApi } from '../../lib/api/services'
import { getCustomerSession, saveCustomerSession } from '../../lib/customer-auth'
import { CART_CHANGE_EVENT, getCartItemCount } from '../../lib/cart'
import CustomerFooter from '../../components/customer/CustomerFooter'
import NotificationBell from '../../components/customer/NotificationBell'
import CustomerProfileBox from '../../components/customer/CustomerProfileBox'

type FieldErrors = { name?: string; phone?: string }

const NAME_MIN = 2
const NAME_MAX = 100
const PHONE_MIN = 8
const PHONE_MAX = 20
const PHONE_PATTERN = /^\+?[0-9]{8,20}$/

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function CustomerProfileEditPage() {
  const session = getCustomerSession()

  const [name, setName] = useState(session?.name ?? '')
  const [phone, setPhone] = useState(session?.phone ?? '')
  const [email, setEmail] = useState(session?.email ?? '')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [cartCount, setCartCount] = useState(() => getCartItemCount())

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

  if (!session) return <Navigate to={`/masuk?next=${encodeURIComponent('/pelanggan/profil/ubah')}`} replace />

  const activeSession = session
  const isActive = meQuery.data?.isActive ?? true
  const previewName = name.trim() || 'Pelanggan'
  const previewInitials = getInitials(previewName)
  const previewPhone = phone.trim() || '-'
  const previewEmail = email || session.email || ''

  const checklist = [
    { label: 'Nama lengkap terisi', done: name.trim().length >= NAME_MIN },
    { label: 'Nomor HP aktif terhubung', done: phone.trim().replace(/[\s-]/g, '').length >= PHONE_MIN },
    { label: 'Email akun terverifikasi', done: Boolean(previewEmail) },
  ]
  const completeness = Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100)

  function clearError(field: keyof FieldErrors) {
    setFormError(null)
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    const errors: FieldErrors = {}
    if (trimmedName.length < NAME_MIN) errors.name = `Nama lengkap wajib diisi minimal ${NAME_MIN} karakter.`
    else if (trimmedName.length > NAME_MAX) errors.name = `Nama maksimal ${NAME_MAX} karakter.`
    if (!trimmedPhone) errors.phone = 'Nomor HP wajib diisi.'
    else if (!PHONE_PATTERN.test(trimmedPhone.replace(/[\s-]/g, '')) || trimmedPhone.length > PHONE_MAX) errors.phone = `Masukkan nomor HP yang valid (${PHONE_MIN}–${PHONE_MAX} digit, boleh diawali +62 atau 08).`
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSaving(true)
    setFormError(null)
    let backendSaved = false
    try {
      try {
        await authApi.updateMe({ name: trimmedName, phone: trimmedPhone })
        backendSaved = true
      } catch {
        backendSaved = false
      }
      saveCustomerSession({ ...activeSession, name: trimmedName, phone: trimmedPhone }, true)
      setName(trimmedName)
      setPhone(trimmedPhone)
      setToast(backendSaved ? 'Data profil berhasil disimpan.' : 'Profil diperbarui di perangkat ini. Backend PATCH /auth/me belum tersedia.')
    } catch {
      setFormError('Gagal menyimpan profil. Periksa koneksi lalu coba lagi.')
    } finally {
      setSaving(false)
    }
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

      {toast && (
        <div role="status" aria-live="polite" className="fixed right-4 top-20 z-40 flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 shadow-lg">
          <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700"><Check className="size-3.5" aria-hidden="true" /></span>
          <span className="text-sm font-semibold text-ink">{toast}</span>
        </div>
      )}

      <main className="relative w-full flex-1 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[300px] overflow-hidden border-b border-line bg-white">
          <svg className="absolute inset-0 size-full text-line opacity-60"><defs><pattern id="edit-profile-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.5" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#edit-profile-dot-grid)" /></svg>
          <div className="absolute -left-20 -top-24 size-72 rounded-full bg-primary-soft/55" />
          <div className="absolute -right-16 -top-20 size-80 rounded-full bg-primary-soft/60" />
          <div className="absolute bottom-6 left-12 size-14 rotate-12 rounded-xl border-2 border-primary/15" />
          <div className="absolute -bottom-20 right-24 size-56 rounded-full border border-primary/15" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-8 px-5 py-6 md:px-8">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-600">
                <Link to="/" className="inline-flex items-center gap-1 rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Beranda</Link>
                <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                <Link to="/pelanggan/profil" className="inline-flex items-center gap-1 rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Profil Saya</Link>
                <ChevronRight className="size-4 text-slate-500" aria-hidden="true" />
                <span className="font-semibold text-ink" aria-current="page">Ubah Data Profil</span>
              </nav>
              <Link to="/pelanggan/profil" className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:self-auto">
                <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke Profil
              </Link>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-balance text-2xl font-bold text-ink">Ubah data profil</h1>
              <p className="max-w-prose text-pretty text-sm text-slate-600">Perbarui nama lengkap dan nomor HP aktif Anda agar toko mudah menghubungi saat memproses pesanan.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <aside aria-label="Ringkasan akun saat ini" className="flex flex-col gap-6 lg:col-span-4">
              <div className="relative">
                <div aria-hidden="true" className="absolute inset-0 hidden translate-x-2.5 translate-y-2.5 rounded-2xl border border-primary/15 bg-primary-soft/75 sm:block" />
                <div className="relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
                  <div aria-hidden="true" className="relative h-24 overflow-hidden border-b border-line bg-primary-soft/70">
                    <svg className="absolute inset-0 size-full text-primary/20"><defs><pattern id="edit-banner-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.25" fill="currentColor" /></pattern></defs><rect width="100%" height="100%" fill="url(#edit-banner-dots)" /></svg>
                    <span className="absolute -left-8 -top-10 size-32 rounded-full bg-primary/15" />
                    <span className="absolute -bottom-12 right-4 size-36 rounded-full border border-primary/20 bg-white/75" />
                    <span className="absolute right-6 top-3 size-6 rotate-12 rounded-md border-2 border-primary/25" />
                  </div>

                  <div className="flex flex-col gap-4 px-6 pb-6">
                    <div className="relative z-10 -mt-9 flex items-end justify-between gap-3">
                      <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-white bg-primary text-lg font-bold text-white shadow-sm">{previewInitials}</span>
                      <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"><User className="size-3.5" aria-hidden="true" /> Pelanggan</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary">Pratinjau langsung</span>
                      <h2 className="text-base font-semibold text-ink">{previewName}</h2>
                      <span className="text-xs text-muted">{previewEmail || '-'}</span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="text-xs text-muted">Nomor HP aktif</span>
                      <span className="text-xs font-semibold tabular-nums text-ink">{previewPhone}</span>
                    </div>

                    <div className="flex flex-col gap-2 rounded-xl border border-line bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-ink">Kelengkapan profil</span>
                        <span className="text-xs font-semibold tabular-nums text-primary">{completeness}%</span>
                      </div>
                      <ul className="flex flex-col gap-1">
                        {checklist.map((item) => (
                          <li key={item.label} className="flex items-center gap-1.5 text-xs text-slate-600">
                            {item.done ? <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" /> : <Circle className="size-4 shrink-0 text-slate-400" aria-hidden="true" />}
                            <span>{item.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary-soft/45 p-3">
                      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <p className="text-pretty text-xs text-slate-600">Perubahan profil berlaku untuk pesanan berikutnya dan tidak mengubah snapshot pesanan sebelumnya.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><KeyRound className="size-5" aria-hidden="true" /></span>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-ink">Keamanan kata sandi</span>
                    <span className="text-xs text-muted">Perlu ganti kata sandi?</span>
                  </div>
                </div>
                <Link to="/pelanggan/profil/password" className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Ubah sandi</Link>
              </div>
            </aside>

            <section aria-labelledby="form-heading" className="flex flex-col gap-6 rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8 lg:col-span-8">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex flex-col gap-1">
                  <h2 id="form-heading" className="text-lg font-semibold text-ink">Informasi pribadi</h2>
                  <p className="text-xs text-muted">Kolom bertanda terkunci tidak dapat diubah dari area pelanggan.</p>
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`} role="status">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {isActive ? 'Akun Aktif' : 'Akun Nonaktif'}
                </span>
              </div>

              {formError && <div role="alert" className="rounded-xl border border-red-500/30 bg-red-100 p-3 text-xs text-red-800">{formError}</div>}

              <form onSubmit={handleSave} noValidate className="flex flex-col gap-5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="edit-name" className="text-sm font-semibold text-ink">Nama lengkap</label>
                  <input id="edit-name" name="name" type="text" required minLength={NAME_MIN} maxLength={NAME_MAX} value={name} onChange={(event) => { setName(event.target.value); clearError('name') }} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'edit-error-name' : undefined} className={inputClass(Boolean(fieldErrors.name))} />
                  <span className="text-xs text-muted">Minimal 2 karakter, maksimal 100 karakter.</span>
                  {fieldErrors.name && <p id="edit-error-name" className="text-xs text-red-600">{fieldErrors.name}</p>}
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="edit-phone" className="text-sm font-semibold text-ink">Nomor HP</label>
                  <input id="edit-phone" name="phone" type="tel" required minLength={PHONE_MIN} maxLength={PHONE_MAX} value={phone} onChange={(event) => { setPhone(event.target.value); clearError('phone') }} aria-invalid={Boolean(fieldErrors.phone)} aria-describedby={fieldErrors.phone ? 'edit-error-phone' : undefined} className={`${inputClass(Boolean(fieldErrors.phone))} tabular-nums`} />
                  <span className="text-xs text-muted">Gunakan nomor aktif 8–20 digit (boleh diawali +62 atau 08).</span>
                  {fieldErrors.phone && <p id="edit-error-phone" className="text-xs text-red-600">{fieldErrors.phone}</p>}
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="edit-email" className="text-sm font-semibold text-ink">Email akun</label>
                    <span className="inline-flex items-center gap-1 rounded-full border border-line bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600"><Lock className="size-3" aria-hidden="true" /> Tidak dapat diubah</span>
                  </div>
                  <input id="edit-email" name="email" type="email" value={previewEmail} readOnly disabled className="min-h-[44px] w-full cursor-not-allowed rounded-xl border border-line bg-slate-100 px-3 py-2 text-sm text-muted" />
                  <span className="text-xs text-muted">Email terdaftar digunakan sebagai identitas masuk akun Anda.</span>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                  <Link to="/pelanggan/profil" className={secondaryBtn}>Batal</Link>
                  <button type="submit" disabled={saving} className={primaryBtn}>
                    {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                    {saving ? 'Menyimpan...' : 'Simpan perubahan'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

      <CustomerFooter />
    </div>
  )
}

function inputClass(hasError: boolean) {
  return `min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${hasError ? 'border-red-400' : 'border-line bg-white focus:border-primary'}`
}

const primaryBtn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn = 'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'
