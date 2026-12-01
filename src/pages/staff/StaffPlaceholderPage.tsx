import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'

const pageTitles: Record<string, string> = {
  pesanan: 'Pesanan',
  produk: 'Produk & Stok',
  notifikasi: 'Notifikasi',
  profil: 'Profil Saya',
}

export default function StaffPlaceholderPage() {
  const segment = useLocation().pathname.split('/')[2] ?? ''
  const title = pageTitles[segment] ?? 'Halaman Staf'

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 py-8 sm:px-8">
      <section className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-line bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft/60 text-primary">
          <Sparkles className="size-6" />
        </span>
        <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 max-w-[420px] text-sm leading-relaxed text-slate-500">
          Halaman {title.toLowerCase()} untuk role staf sedang disiapkan. Sementara ini kamu bisa
          kembali ke dashboard operasional.
        </p>
        <Link
          to="/staff/dashboard"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Dashboard
        </Link>
      </section>
    </div>
  )
}
