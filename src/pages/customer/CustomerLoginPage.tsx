import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShoppingBag,
  Store,
  UserPlus,
} from 'lucide-react'
import { AuthError } from '../../lib/auth'
import { loginCustomer, loginCustomerWithGoogle, saveCustomerSession } from '../../lib/customer-auth'
import GoogleLoginButton from '../../components/customer/GoogleLoginButton'

type FieldErrors = {
  email?: string
  password?: string
}

const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function sanitizeNext(raw: string | null): string | null {
  if (!raw) return null
  if (!raw.startsWith('/') || raw.startsWith('//')) return null
  if (raw === '/' || raw.startsWith('/masuk') || raw.startsWith('/daftar') || raw.startsWith('/lupa-password')) return null
  return raw
}

const features = [
  {
    icon: ShoppingBag,
    title: 'Keranjang lokal tetap tersimpan',
    description: 'Belanjaan yang sudah Anda pilih sebelum masuk tidak akan hilang.',
  },
  {
    icon: Clock,
    title: 'Pantau pesanan real-time',
    description: 'Lihat perubahan status dari pending, diproses, hingga selesai.',
  },
  {
    icon: Info,
    title: 'Pembayaran langsung ke toko',
    description: 'Bayar langsung ke toko; Ratis tidak memproses pembayaran.',
  },
]

export default function CustomerLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const next = sanitizeNext(searchParams.get('next'))
  const expired = (location.state as { expired?: boolean } | null)?.expired ?? false

  function clearFieldError(field: keyof FieldErrors) {
    setFormError(null)
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleGoogleCredential(idToken: string) {
    if (loading) return

    setFormError(null)
    setLoading(true)

    try {
      const session = await loginCustomerWithGoogle(idToken)
      saveCustomerSession(session)
      navigate(next ?? '/pelanggan', { replace: true })
    } catch (error) {
      if (error instanceof AuthError) {
        setFormError(error.message)
      } else {
        setFormError('Gagal masuk dengan Google. Periksa koneksi lalu coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    const nextErrors: FieldErrors = {}
    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      nextErrors.email = 'Masukkan alamat email yang valid.'
    } else if (!EMAIL_FORMAT_PATTERN.test(trimmedEmail)) {
      nextErrors.email = 'Masukkan alamat email yang valid.'
    }

    if (!password) {
      nextErrors.password = 'Password minimal 8 karakter.'
    } else if (password.length < 8) {
      nextErrors.password = 'Password minimal 8 karakter.'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFormError(null)
    setLoading(true)

    try {
      const session = await loginCustomer({ email: trimmedEmail, password })
      saveCustomerSession(session)
      navigate(next ?? '/pelanggan', { replace: true })
    } catch (error) {
      if (error instanceof AuthError) {
        setFormError(error.message)
      } else {
        setFormError('Gagal masuk. Periksa koneksi lalu coba lagi.')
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
            <span className="hidden text-xs text-muted sm:inline">Belum punya akun?</span>
            <Link
              to="/daftar"
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              <span>Daftar</span>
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
              aria-label="Informasi platform Ratis"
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
                    Belanja dari UMKM aktif dengan tenang dan jelas
                  </h1>
                  <p className="text-pretty text-xs text-muted">
                    Masuk untuk melanjutkan checkout, memantau status pesanan, dan menerima pembaruan langsung dari toko.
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

          <section aria-labelledby="login-heading" className="lg:col-span-7">
            <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:ml-auto lg:mr-0">
              <div className="h-1.5 w-full bg-primary" />
              <div className="flex flex-col gap-5 p-6 md:p-8">
                <header className="flex items-start gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <LogIn className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 id="login-heading" className="text-2xl font-bold text-ink">Masuk</h2>
                    <p className="text-xs text-muted">
                      Gunakan email dan kata sandi akun Anda untuk masuk ke area pelanggan atau panel peran Anda.
                    </p>
                  </div>
                </header>

                {expired && !formError && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs leading-relaxed text-blue-900"
                  >
                    <Info className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
                    <p>Sesi Anda berakhir. Silakan masuk kembali.</p>
                  </div>
                )}

                <div
                  id="login-error-alert"
                  role="alert"
                  className={`items-start gap-2 rounded-xl border border-red-500/30 bg-red-100 p-3 ${formError ? 'flex' : 'hidden'}`}
                >
                  <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <span id="login-error-title" className="text-sm font-semibold text-red-800">Gagal masuk</span>
                    <span id="login-error-msg" className="text-xs text-red-800">{formError}</span>
                  </div>
                </div>

                <form id="login-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="login-email" className="text-sm font-semibold text-ink">Email</label>
                    <div className="relative flex items-center">
                      <Mail className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        autoFocus
                        required
                        placeholder="nama@email.com"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          clearFieldError('email')
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                        className={`min-h-[44px] w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                          fieldErrors.email ? 'border-red-400 focus:border-red-400' : 'border-line focus:border-primary'
                        }`}
                      />
                    </div>
                    {fieldErrors.email && (
                      <span id="login-email-error" className="text-xs text-red-600">{fieldErrors.email}</span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="login-password" className="text-sm font-semibold text-ink">Password</label>
                    <div className="relative flex items-center">
                      <Lock className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        placeholder="Masukkan password Anda"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          clearFieldError('password')
                        }}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                        className={`min-h-[44px] w-full rounded-xl border bg-white py-2 pl-9 pr-11 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                          fieldErrors.password ? 'border-red-400 focus:border-red-400' : 'border-line focus:border-primary'
                        }`}
                      />
                      <button
                        id="toggle-login-password"
                        type="button"
                        onClick={() => setShowPassword((current) => !current)}
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        aria-pressed={showPassword}
                        className="absolute right-0 inline-flex size-[44px] items-center justify-center rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <span id="login-password-error" className="text-xs text-red-600">{fieldErrors.password}</span>
                    )}
                    <div className="flex justify-end">
                      <Link
                        to="/lupa-password"
                        className="inline-flex min-h-[44px] items-center rounded-lg text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        Lupa password?
                      </Link>
                    </div>
                  </div>

                  <button
                    id="login-submit-btn"
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-80"
                  >
                    {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    <span id="login-btn-label">{loading ? 'Memproses...' : 'Masuk'}</span>
                  </button>
                </form>

                <div className="flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-xs font-medium text-muted">atau</span>
                  <span className="h-px flex-1 bg-line" />
                </div>

                <GoogleLoginButton onCredential={handleGoogleCredential} disabled={loading} />

                <footer className="flex flex-col gap-2 border-t border-line pt-4 text-center text-xs text-muted">
                  <p>
                    Belum punya akun?{' '}
                    <Link to="/daftar" className="rounded-lg font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      Daftar sebagai pelanggan
                    </Link>
                  </p>
                  <p>
                    Halaman ini digunakan bersama oleh pelanggan, pemilik toko, staf, dan admin; Anda akan diarahkan otomatis sesuai peran akun.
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
          <span>Halaman Masuk Bersama</span>
        </div>
      </footer>
    </div>
  )
}
