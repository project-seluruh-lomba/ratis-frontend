import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Store,
} from 'lucide-react'
import { AuthError } from '../../lib/auth'
import { requestCustomerPasswordReset } from '../../lib/customer-auth'

const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const steps = [
  {
    icon: Mail,
    title: 'Masukkan email terdaftar',
    description: 'Gunakan alamat email yang Anda pakai saat mendaftar akun.',
  },
  {
    icon: Inbox,
    title: 'Buka tautan di kotak masuk',
    description: 'Periksa folder utama atau spam jika pesan belum terlihat.',
  },
  {
    icon: KeyRound,
    title: 'Buat kata sandi baru',
    description: 'Riwayat pesanan dan keranjang lokal Anda tetap aman.',
  },
]

const inputBaseClass =
  'min-h-[44px] w-full rounded-xl border bg-white py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20'

export default function CustomerForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    const trimmedEmail = email.trim().toLowerCase()
    setFormError(null)

    if (!trimmedEmail || !EMAIL_FORMAT_PATTERN.test(trimmedEmail)) {
      setEmailError('Masukkan alamat email yang valid.')
      return
    }
    setEmailError(null)
    setLoading(true)

    try {
      await requestCustomerPasswordReset(trimmedEmail)
      setSubmitted(true)
    } catch (error) {
      if (error instanceof AuthError) {
        setFormError(error.message || 'Gagal mengirim tautan pemulihan. Periksa koneksi lalu coba lagi.')
      } else {
        setFormError('Gagal mengirim tautan pemulihan. Periksa koneksi lalu coba lagi.')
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
            <span className="hidden text-xs text-muted sm:inline">Ingat kata sandi?</span>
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
              aria-label="Panduan pemulihan akun Ratis"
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
                    Pulihkan akses akun Anda dengan aman
                  </h1>
                  <p className="text-pretty text-xs text-muted">
                    Ikuti tiga langkah singkat di bawah ini untuk mengatur ulang kata sandi akun Ratis Anda.
                  </p>
                </div>

                <ul className="flex flex-col gap-3 border-t border-line pt-3">
                  {steps.map(({ icon: Icon, title, description }) => (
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

          <section aria-labelledby="forgot-heading" className="lg:col-span-7">
            <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:ml-auto lg:mr-0">
              <div className="h-1.5 w-full bg-primary" />
              <div className="flex flex-col gap-5 p-6 md:p-8">
                <header className="flex items-start gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <KeyRound className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 id="forgot-heading" className="text-2xl font-bold text-ink">Lupa kata sandi</h2>
                    <p className="text-xs text-muted">
                      Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
                    </p>
                  </div>
                </header>

                <div
                  id="forgot-error-alert"
                  role="alert"
                  className={`items-start gap-2 rounded-xl border border-red-500/30 bg-red-100 p-3 ${formError ? 'flex' : 'hidden'}`}
                >
                  <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-red-800">Gagal mengirim tautan pemulihan</span>
                      <span className="text-xs text-red-800">{formError}</span>
                    </div>
                  </div>
                </div>

                <div
                  id="forgot-success-alert"
                  role="status"
                  className={`items-start gap-3 rounded-xl border border-green-500/30 bg-green-100 p-3 ${submitted ? 'flex' : 'hidden'}`}
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-green-800">Tautan pemulihan dikirim</span>
                    <span id="forgot-success-msg" className="text-xs text-green-800">
                      Jika email terdaftar di Ratis, tautan atur ulang kata sandi telah dikirim ke kotak masuk Anda.
                    </span>
                  </div>
                </div>

                <form id="forgot-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="forgot-email" className="text-sm font-semibold text-ink">Email terdaftar</label>
                    <div className="relative flex items-center">
                      <Mail className="pointer-events-none absolute left-3 size-4 text-muted" aria-hidden="true" />
                      <input
                        id="forgot-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        autoFocus
                        required
                        placeholder="nama@email.com"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          setEmailError(null)
                          setFormError(null)
                        }}
                        onBlur={(event) => setEmail(event.target.value.trim().toLowerCase())}
                        aria-invalid={Boolean(emailError)}
                        aria-describedby={emailError ? 'forgot-email-error' : undefined}
                        className={`${inputBaseClass} ${emailError ? 'border-red-400 focus:border-red-400' : 'border-line focus:border-primary'}`}
                      />
                    </div>
                    {emailError && (
                      <span id="forgot-email-error" className="text-xs text-red-600">{emailError}</span>
                    )}
                  </div>

                  <button
                    id="forgot-submit-btn"
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-80"
                  >
                    {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    <span id="forgot-btn-label">
                      {loading ? 'Mengirim...' : submitted ? 'Kirim ulang tautan' : 'Kirim tautan pemulihan'}
                    </span>
                  </button>
                </form>

                <footer className="border-t border-line pt-4 text-center text-xs text-muted">
                  <p>
                    Sudah ingat kata sandi Anda?{' '}
                    <Link to="/masuk" className="rounded-lg font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      Kembali ke Masuk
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
          <span>Pemulihan Kata Sandi</span>
        </div>
      </footer>
    </div>
  )
}
