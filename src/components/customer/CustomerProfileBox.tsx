import { Link } from 'react-router-dom'
import { User } from 'lucide-react'
import { getCustomerSession } from '../../lib/customer-auth'

type CustomerProfileBoxProps = {
  className?: string
}

export default function CustomerProfileBox({ className = '' }: CustomerProfileBoxProps) {
  const session = getCustomerSession()
  if (!session) return null

  return (
    <Link
      to="/pelanggan/profil"
      aria-label="Profil saya"
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-slate-100 px-2 py-1 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${className}`}
    >
      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-green-700 text-white">
        <User className="size-4" aria-hidden="true" />
      </span>
      <span className="hidden max-w-[140px] truncate text-sm font-semibold text-ink sm:inline">
        {session.name || 'Pelanggan Ratis'}
      </span>
    </Link>
  )
}
