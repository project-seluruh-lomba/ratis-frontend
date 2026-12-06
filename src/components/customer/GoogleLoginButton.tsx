import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID, loadGoogleIdentityServices } from '../../lib/google-auth'

type GoogleLoginButtonProps = {
  onCredential: (idToken: string) => void
  disabled?: boolean
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export default function GoogleLoginButton({ onCredential, disabled = false }: GoogleLoginButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onCredential)
  const [useFallback, setUseFallback] = useState(!GOOGLE_CLIENT_ID)
  const [hint, setHint] = useState<string | null>(
    GOOGLE_CLIENT_ID ? null : 'Setel VITE_GOOGLE_CLIENT_ID untuk mengaktifkan Google login.',
  )

  useEffect(() => {
    callbackRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let cancelled = false

    if (!GOOGLE_CLIENT_ID) return

    loadGoogleIdentityServices()
      .then((google) => {
        if (cancelled || !containerRef.current) return
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) callbackRef.current(response.credential)
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          context: 'signin',
          ux_mode: 'popup',
        })
        containerRef.current.innerHTML = ''
        google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: containerRef.current.offsetWidth || 320,
          locale: 'id',
        })
      })
      .catch(() => {
        if (cancelled) return
        setUseFallback(true)
        setHint('Gagal memuat Google login. Periksa koneksi lalu muat ulang.')
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (useFallback) {
    return (
      <div className="flex flex-col gap-1">
        <button
          id="google-login-btn"
          type="button"
          disabled
          aria-disabled="true"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink opacity-60"
        >
          <GoogleIcon />
          <span>Lanjutkan dengan Google</span>
        </button>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <div ref={containerRef} className={`w-full ${disabled ? 'pointer-events-none opacity-60' : ''}`} />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}
