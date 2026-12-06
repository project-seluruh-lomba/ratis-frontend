import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Phone,
  Store,
  User,
  UserCheck,
} from 'lucide-react'
import { AuthError } from '../../lib/auth'
import {
  getCustomerSession,
  registerCustomer,
  saveCustomerSession,
} from '../../lib/customer-auth'

type FieldErrors = {
  name?: string
  email?: string
  phone?: string
  password?: string
  confirmPassword?: string
}

type FieldName = keyof FieldErrors

type FormValues = {
  name: string
  email: string
  phone: string
  password: string
  confirmPassword: string
}

const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9]{8,20}$/

function sanitizeNext(raw: string | null): string | null {
  if (!raw) return null
  if (!raw.startsWith('/') || raw.startsWith('//')) return null
  if (raw === '/' || raw.startsWith('/masuk') || raw.startsWith('/daftar')) return null
  return raw
}

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}

  const name = values.name.trim()
  if (!name) errors.name = 'Nama wajib diisi.'
  else if (name.length < 2) errors.name = 'Nama minimal 2 karakter.'
  else if (name.length > 100) errors.name = 'Nama maksimal 100 karakter.'

  const email = values.email.trim().toLowerCase()
  if (!email) errors.email = 'Masukkan alamat email yang valid.'
  else if (!EMAIL_FORMAT_PATTERN.test(email)) errors.email = 'Masukkan alamat email yang valid.'

  const phone = values.phone.trim().replace(/[\s-]/g, '')
  if (!phone) errors.phone = 'Nomor HP wajib diisi.'
  else if (!PHONE_PATTERN.test(phone)) errors.phone = 'Nomor HP 8–20 digit, boleh diawali +62.'

  if (!values.password) errors.password = 'Password wajib diisi.'
  else if (values.password.length < 8) errors.password = 'Password minimal 8 karakter.'
  else if (values.password.length > 72) errors.password = 'Password maksimal 72 karakter.'

  if (!values.confirmPassword) errors.confirmPassword = 'Konfirmasi password wajib diisi.'
  else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Konfirmasi password tidak sama.'
  }

  return errors
}

function mapServerFieldErrors(message: string): FieldErrors {
  const lower = message.toLowerCase()
  const errors: FieldErrors = {}
  if (lower.includes('email')) errors.email = message
  if (lower.includes('name') || lower.includes('nama')) errors.name = message
  if (lower.includes('phone') || lower.includes('nomor') || lower.includes('hp')) errors.phone = message
  if (lower.includes('confirm')) errors.confirmPassword = message
  else if (lower.includes('password')) errors.password = message
  return errors
}

const features = [
  {
    icon: CheckCircle2,
    title: 'Langsung siap checkout',
    description: 'Setelah mendaftar, Anda langsung masuk dan bisa menyelesaikan pesanan.',
  },
  {
    icon: Bell,
    title: 'Notifikasi status pesanan',
    description: 'Terima pembaruan di dalam aplikasi setiap pesanan diproses atau selesai.',
  },
  {
    icon: Info,
    title: 'Pembayaran langsung ke toko',
    description: 'Bayar langsung ke toko; Ratis tidak memproses pembayaran.',
  },
]

const inputBaseClass =
  'min-h-[44px] w-full rounded-xl border bg-white py-2 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20'

function borderClass(hasError: boolean, extra = '') {
  const base = hasError ? 'border-red-400 focus:border-red-400' : 'border-line focus:border-primary'
  return `${base} ${extra}`.trim()
}

export default function CustomerRegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const formRef = useRef<HTMLFormElement>(null)

  const [values, setValues] = useState<FormValues>({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [success, setSuccess] = useState(false)

  const next = sanitizeNext(searchParams.get('next'))

  if (getCustomerSession()) {
    return <Navigate to={next ?? '/'} replace />
  }

  function updateField(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setFormError(null)
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  function clearFieldError(field: FieldName) {
    setFormError(null)
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    const trimmedValues: FormValues = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      password: values.password,
      confirmPassword: values.confirmPassword,
    }

    const nextErrors = validate(trimmedValues)
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFormError(null)
    setLoading(true)

    try {
      const session = await registerCustomer(trimmedValues)
      saveCustomerSession(session)
      setSuccess(true)
      await new Promise((resolve) => setTimeout(resolve, 900))
      navigate(next ?? '/', { replace: true, state: { registered: true } })
    } catch (error) {
      if (error instanceof AuthError) {
        if (error.code === 'email-taken') {
          setFieldErrors((current) => ({ ...current, email: error.message }))
          setFormError('Email sudah terdaftar. Gunakan email lain atau masuk dengan akun Anda.')
        } else if (error.code === 'validation') {
          const serverErrors = mapServerFieldErrors(error.message)
          setFieldErrors((current) => ({ ...current, ...serverErrors }))
          if (Object.keys(serverErrors).length === 0) setFormError(error.message)
        } else {
          setFormError(error.message || 'Gagal mendaftar. Periksa koneksi lalu coba lagi.')
        }
      } else {
        setFormError('Gagal mendaftar. Periksa koneksi lalu coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-ink antialiased">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-5 md:px-8">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold text-ink">Ratis</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted sm:inline">Sudah punya akun?</span>
            <Link
              to="/masuk"
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogIn className="size-4" aria-hidden="true" />
              <span>Masuk</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 items-center overflow-hidden px-5 py-10 md:px-8">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-line opacity-70">
          <defs>
            <pattern id="ratis-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ratis-dot-grid)" />
        </svg>

        <div aria-hidden="true" className="pointer-events-none absolute -left-28 -top-28 size-80 rounded-full bg-primary-soft/60" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 size-96 rounded-full border border-primary/15" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-12 left-12 size-24 rotate-12 rounded-xl border-2 border-primary/15" />
        <div aria-hidden="true" className="pointer-events-none absolute right-16 top-16 size-16 -rotate-12 rounded-lg bg-primary-soft/50" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 size-96 rounded-full bg-primary-soft/50" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-12 size-80 rounded-full border border-primary/15" />

        <div className="relative z-10 mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <div aria-hidden="true" className="absolute inset-0 hidden translate-x-3 translate-y-3 rounded-2xl border border-primary/15 bg-primary-soft/70 lg:block" />
            <section
              aria-label="Keuntungan akun pelanggan Ratis"
              className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
            >
              <div className="relative border-b border-line bg-slate-100">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrCMEF2mWmuz2XW8aO2ZG8AYiEFNoeDC9UI217IG5WeWoIBucTyIAjxBe9yJPzVqYMdW0XuxQfqnrZTcERNkxYbXk4fvAkAAeZoht3_rJkPKFHBi6cdxOsoaCCrzKLBgn8wPTm-cBWgimx-Qw7g7Y3E_wGJwxhELX7TnqCcQ_T4ke5C0_-OnjGcujkfW99zBEu51l8KX9qZAkoBmCHmQsNx1Udf6PsnFoNvLNSy3i9UtLjbJoKVL7Iunxq2qpQ"
                  alt="Produk pilihan dari UMKM aktif di platform Ratis"
                  className="h-48 w-full object-cover"
                />
              </div>

              <div className="flex flex-col gap-4 p-6">
                <div className="flex flex-col gap-1">
                  <h1 className="text-balance text-lg font-semibold text-ink">
                    Buat akun pelanggan dalam hitungan menit
                  </h1>
                  <p className="text-pretty text-xs text-muted">
                    Akun langsung aktif tanpa perlu verifikasi admin dan tidak membuat toko.
                  </p>
                </div>

                <ul className="flex flex-col gap-3 border-t border-line pt-3">
                  {features.map(({ icon: Icon, title, description }) => (
                    <li key={title} className="flex items-start gap-3">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-ink">{title}</span>
                        <span className="text-xs text-muted">{description}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          <section aria-labelledby="register-heading" className="lg:col-span-7">
            <div className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:ml-auto lg:mr-0">
              <div className="h-1.5 w-full bg-primary" />
              <div className="flex flex-col gap-5 p-6 md:p-8">
                <header className="flex items-start gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <UserCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 id="register-heading" className="text-2xl font-bold text-ink">Buat akun pelanggan</h2>
                    <p className="text-xs text-muted">
                      Khusus akun pembeli — tidak perlu membuat toko. Akun pelanggan tidak membuat toko.
                    </p>
                  </div>
                </header>

                <div
                  id="register-error-alert"
                  role="alert"
                  className={`items-start gap-2 rounded-xl border border-red-500/30 bg-red-100 p-3 ${formError ? 'flex' : 'hidden'}`}
                >
                  <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-red-800">Gagal mendaftar</span>
                      <span className="text-xs text-red-800">{formError}</span>
                    </div>
                    <div>
                      <button
                        id="register-retry-btn"
                        type="button"
                        disabled={loading}
                        onClick={() => formRef.current?.requestSubmit()}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Coba lagi
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  role="status"
                  className={`items-start gap-2 rounded-xl border border-green-500/30 bg-green-100 p-3 ${success ? 'flex' : 'hidden'}`}
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-green-800">Akun berhasil dibuat</span>
                    <span className="text-xs text-green-800">Anda masuk otomatis. Mengarahkan Anda ke halaman berikutnya...</span>
                  </div>
                </div>

                <form id="register-form" ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="register-name" className="text-sm font-semibold text-ink">Nama lengkap</label>
                    <div className="relative flex items-center">
                      <User className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="register-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        autoFocus
                        required
                        minLength={2}
                        maxLength={100}
                        placeholder="Contoh: Budi Santoso"
                        value={values.name}
                        onChange={(event) => updateField('name', event.target.value)}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                        className={`${inputBaseClass} pl-9 pr-3 ${borderClass(Boolean(fieldErrors.name))}`}
                      />
                    </div>
                    {fieldErrors.name && (
                      <span id="register-name-error" className="text-xs text-red-600">{fieldErrors.name}</span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="register-email" className="text-sm font-semibold text-ink">Email</label>
                      <div className="relative flex items-center">
                        <Mail className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                        <input
                          id="register-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          required
                          placeholder="nama@email.com"
                          value={values.email}
                          onChange={(event) => updateField('email', event.target.value)}
                          onBlur={(event) => {
                            const normalized = event.target.value.trim().toLowerCase()
                            updateField('email', normalized)
                            clearFieldError('email')
                          }}
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                          className={`${inputBaseClass} pl-9 pr-3 ${borderClass(Boolean(fieldErrors.email))}`}
                        />
                      </div>
                      {fieldErrors.email && (
                        <span id="register-email-error" className="text-xs text-red-600">{fieldErrors.email}</span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="register-phone" className="text-sm font-semibold text-ink">Nomor HP</label>
                      <div className="relative flex items-center">
                        <Phone className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                        <input
                          id="register-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          required
                          minLength={8}
                          maxLength={20}
                          placeholder="081234567890"
                          value={values.phone}
                          onChange={(event) => updateField('phone', event.target.value)}
                          aria-invalid={Boolean(fieldErrors.phone)}
                          aria-describedby={fieldErrors.phone ? 'register-phone-error' : undefined}
                          className={`${inputBaseClass} pl-9 pr-3 ${borderClass(Boolean(fieldErrors.phone))}`}
                        />
                      </div>
                      {fieldErrors.phone && (
                        <span id="register-phone-error" className="text-xs text-red-600">{fieldErrors.phone}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="register-password" className="text-sm font-semibold text-ink">Password</label>
                    <div className="relative flex items-center">
                      <Lock className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="register-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        maxLength={72}
                        placeholder="Minimal 8 karakter"
                        value={values.password}
                        onChange={(event) => updateField('password', event.target.value)}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={`register-password-hint${fieldErrors.password ? ' register-password-error' : ''}`}
                        className={`${inputBaseClass} pl-9 pr-11 ${borderClass(Boolean(fieldErrors.password))}`}
                      />
                      <button
                        id="toggle-register-password"
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        aria-pressed={showPassword}
                        className="absolute right-0 inline-flex size-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                      </button>
                    </div>
                    <span id="register-password-hint" className="text-xs text-muted">
                      Gunakan 8–72 karakter agar akun tetap aman.
                    </span>
                    {fieldErrors.password && (
                      <span id="register-password-error" className="text-xs text-red-600">{fieldErrors.password}</span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="register-confirm-password" className="text-sm font-semibold text-ink">Konfirmasi password</label>
                    <div className="relative flex items-center">
                      <Lock className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="register-confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        placeholder="Ulangi password Anda"
                        value={values.confirmPassword}
                        onChange={(event) => updateField('confirmPassword', event.target.value)}
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        aria-describedby={fieldErrors.confirmPassword ? 'register-confirm-error' : undefined}
                        className={`${inputBaseClass} pl-9 pr-11 ${borderClass(Boolean(fieldErrors.confirmPassword))}`}
                      />
                      <button
                        id="toggle-register-confirm-password"
                        type="button"
                        onClick={() => setShowConfirmPassword((current) => !current)}
                        aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
                        aria-pressed={showConfirmPassword}
                        className="absolute right-0 inline-flex size-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {showConfirmPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <span id="register-confirm-error" className="text-xs text-red-600">{fieldErrors.confirmPassword}</span>
                    )}
                  </div>

                  <button
                    id="register-submit-btn"
                    type="submit"
                    disabled={loading || success}
                    className="mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-80"
                  >
                    {(loading || success) && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    <span id="register-btn-label">{loading || success ? 'Mendaftar...' : 'Daftar'}</span>
                  </button>
                </form>

                <footer className="border-t border-line pt-4 text-center text-xs text-muted">
                  <p>
                    Sudah punya akun?{' '}
                    <Link to="/masuk" className="rounded-lg font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      Masuk
                    </Link>
                  </p>
                </footer>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="mt-auto border-t border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-5 py-4 text-xs text-muted sm:flex-row sm:items-center md:px-8">
          <span>Ratis — Platform UMKM Indonesia</span>
          <span>Registrasi Pelanggan</span>
        </div>
      </footer>
    </div>
  )
}
