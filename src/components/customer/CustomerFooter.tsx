import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, Store } from 'lucide-react'
import { openCustomerNotifications } from '../../lib/customer-notifications'

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded'

export default function CustomerFooter() {
  const [currentYear] = useState(() => new Date().getFullYear())

  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <Link to="/" className={`inline-flex items-center gap-2 ${focusRing}`}>
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                <Store className="size-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold text-ink">Ratis</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-muted">
              Platform digitalisasi UMKM Indonesia. Jelajahi toko aktif dan buat pesanan langsung ke toko.
            </p>
          </div>

          <nav aria-label="Belanja" className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink">Belanja</h3>
            <Link to="/" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Beranda</Link>
            <Link to="/keranjang" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Keranjang</Link>
            <Link to="/pelanggan/pesanan" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Pesanan saya</Link>
            <button type="button" onClick={openCustomerNotifications} className={`text-left text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Notifikasi</button>
          </nav>

          <nav aria-label="Akun pelanggan" className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink">Akun pelanggan</h3>
            <Link to="/masuk" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Masuk</Link>
            <Link to="/daftar" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Daftar</Link>
            <Link to="/pelanggan/profil" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Profil saya</Link>
            <Link to="/lupa-password" className={`text-xs text-muted transition-colors hover:text-primary ${focusRing}`}>Lupa password</Link>
          </nav>

          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink">Pembayaran</h3>
            <p className="text-xs leading-relaxed text-muted">
              Bayar langsung ke toko; Ratis tidak memproses pembayaran. Tunai / Transfer Bank ke toko.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <Info className="size-4" aria-hidden="true" />
              Tanpa pembayaran dalam sistem
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <span>&copy; {currentYear} Ratis — Platform UMKM Indonesia</span>
          <span>Area Pelanggan</span>
        </div>
      </div>
    </footer>
  )
}
