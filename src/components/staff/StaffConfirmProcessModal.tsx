import { useEffect, useState } from 'react'
import { Check, Clock3, Coffee, Info, User, X } from 'lucide-react'
import type { StaffOrderDetail } from '../../lib/staff-order-detail-data'

type StaffConfirmProcessModalProps = {
  order: StaffOrderDetail
  staffName: string
  onClose: () => void
  onConfirm: () => void
}

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp${numberFormatter.format(value)}`
}

function shiftTime(time: string, minutes: number) {
  const clock = time.replace(' WIB', '').replace('.', ':')
  const [hours, mins] = clock.split(':').map(Number)
  const total = hours * 60 + mins + minutes
  const hour = Math.floor(total / 60) % 24
  const minute = total % 60

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} WIB`
}

const automationSteps = [
  'Tiket rakitan otomatis dikirim ke display Barista Bar & Dapur.',
  'Stok bahan baku otomatis terpotong dari sistem persediaan kasir.',
  'Notifikasi status persiapan terkirim ke WhatsApp/layar antrean pelanggan.',
]

export default function StaffConfirmProcessModal({
  order,
  staffName,
  onClose,
  onConfirm,
}: StaffConfirmProcessModalProps) {
  const [automation, setAutomation] = useState<boolean[]>(() =>
    automationSteps.map(() => true),
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const itemCount = order.items.length
  const totalPortions = order.items.reduce((total, item) => total + item.qty, 0)
  const targetTime = shiftTime(order.receivedAt, 12)

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-process-title"
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-[424px] overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-[0_24px_64px_rgba(15,23,42,0.24)] sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#dcf5ef] text-primary">
            <Coffee className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="confirm-process-title"
              className="text-[16.5px] font-extrabold leading-snug tracking-tight text-ink"
            >
              Konfirmasi Proses Pesanan
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
              Pesanan {order.code} akan diubah ke status{' '}
              <span className="font-bold text-ink">&quot;Diproses&quot;</span> dan tiket antrean
              diteruskan ke tim barista/dapur.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#f2f5fb] px-3 py-2.5">
          <User className="size-4 shrink-0 text-slate-500" />
          <p className="text-[11.5px] font-bold text-ink">{order.customer}</p>
          <span className="text-[10px] text-slate-400">•</span>
          <p className="text-[11px] text-slate-600">
            {order.serviceType} ({order.spot})
          </p>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-1 text-[9.5px] font-bold text-emerald-700">
            <Check className="size-2.5" />
            Lunas {order.paymentMethod}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#f2f5fb] p-3.5">
            <p className="text-[8.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Total Tagihan
            </p>
            <p className="mt-1.5 text-[18px] font-extrabold leading-none tracking-tight text-ink">
              {formatRupiah(order.total)}
            </p>
            <p className="mt-1.5 text-[10px] text-slate-500">
              {itemCount} Item Pesanan ({totalPortions} Porsi)
            </p>
          </div>
          <div className="rounded-xl bg-[#f2f5fb] p-3.5">
            <p className="text-[8.5px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Target Waktu Saji (SLA)
            </p>
            <p className="mt-1.5 flex items-center gap-1 text-[18px] font-extrabold leading-none tracking-tight text-ink">
              10 Menit
              <Clock3 className="size-3.5 text-slate-400" />
            </p>
            <p className="mt-1.5 text-[10px] text-slate-500">Batas Maks {targetTime}</p>
          </div>
        </div>

        {order.note && (
          <div className="mt-3 flex gap-2 rounded-xl border border-[#fde9b8] bg-[#fffbeb] p-3.5">
            <Info className="mt-0.5 size-4 shrink-0 text-[#d9a441]" />
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] font-bold text-[#b45309]">Catatan Khusus:</p>
              <p className="mt-1 text-[10.5px] italic leading-relaxed text-slate-700">
                &quot;{order.note}&quot;
              </p>
            </div>
          </div>
        )}

        <div className="mt-4">
          <p className="text-[8.5px] font-extrabold uppercase tracking-[0.09em] text-slate-500">
            Otomasi Alur Operasional
          </p>
          <div className="mt-2 space-y-2.5">
            {automationSteps.map((step, index) => {
              const checked = automation[index]

              return (
                <button
                  key={step}
                  type="button"
                  aria-pressed={checked}
                  onClick={() =>
                    setAutomation((current) =>
                      current.map((value, position) => (position === index ? !value : value)),
                    )
                  }
                  className="flex w-full items-start gap-2 text-left"
                >
                  <span
                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition ${
                      checked
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                  >
                    <Check className="size-3" />
                  </span>
                  <span className="text-[10.5px] leading-relaxed text-slate-600">{step}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-xl text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Kembali / Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex h-11 flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-[#0b4a45] px-4 text-[11.5px] font-bold text-white transition hover:bg-[#093d39]"
          >
            <Check className="size-4" />
            Ya, Proses Pesanan
          </button>
        </div>

        <p className="mt-2.5 text-center text-[9px] text-slate-400">
          Diproses oleh {staffName} • Terminal POS-UTAMA-A
        </p>
      </div>
    </div>
  )
}
