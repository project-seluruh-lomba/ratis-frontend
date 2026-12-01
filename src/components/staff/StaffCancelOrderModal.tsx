import { useEffect, useState } from 'react'
import { ClipboardList, Split, TriangleAlert, User, X } from 'lucide-react'

export type StaffCancelOrderSummary = {
  code: string
  customer: string
  serviceType: string
  spot: string
  paymentMethod: string
  total: number
  items: { qty: number; name: string }[]
}

type StaffCancelOrderModalProps = {
  order: StaffCancelOrderSummary
  staffName: string
  staffCode: string
  onClose: () => void
  onConfirm: (reason: string) => void
}

const numberFormatter = new Intl.NumberFormat('id-ID')

function formatRupiah(value: number) {
  return `Rp${numberFormatter.format(value)}`
}

const cancelReasons = [
  'Bahan Baku Habis di Bar / Dapur',
  'Pelanggan Meminta Pembatalan',
  'Kesalahan Input Menu / Antrean',
  'Kendala Mesin / Operasional Lain',
]

export default function StaffCancelOrderModal({
  order,
  staffName,
  staffCode,
  onClose,
  onConfirm,
}: StaffCancelOrderModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>(cancelReasons[0])
  const [detail, setDetail] = useState('')

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const trimmedDetail = detail.trim()
  const detailIsValid = trimmedDetail.length >= 10 && trimmedDetail.length <= 300
  const itemCount = order.items.reduce((total, item) => total + item.qty, 0)
  const itemsSummary = order.items
    .map((item) => `${item.qty}x ${item.name}`)
    .join(', ')

  function handleConfirm() {
    if (!detailIsValid) return
    onConfirm(`${selectedReason}. ${trimmedDetail}`)
  }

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
        aria-labelledby="cancel-order-title"
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-line bg-white shadow-[0_24px_64px_rgba(15,23,42,0.24)]"
      >
        <div className="h-1 bg-gradient-to-r from-[#b91c1c] via-[#ef4444] to-[#fca5a5]" />

        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#dc2626]">
              <TriangleAlert className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id="cancel-order-title"
                className="text-[16.5px] font-extrabold leading-snug tracking-tight text-ink"
              >
                Batalkan Pesanan {order.code}?
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                Tindakan ini akan menghentikan proses pesanan pelanggan dan mengembalikan seluruh
                stok item secara otomatis.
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

          <div className="mt-4 rounded-xl bg-[#f2f5fb] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <User className="size-4 shrink-0 text-slate-500" />
              <p className="text-[11.5px] font-bold text-ink">{order.customer}</p>
              <span className="text-[10px] text-slate-400">•</span>
              <p className="text-[11px] font-semibold text-slate-600">{order.spot}</p>
              <p className="text-[10.5px] text-slate-500">{order.serviceType}</p>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-1 text-[9.5px] font-bold text-emerald-700">
                Lunas {order.paymentMethod}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-start gap-2 border-t border-[#e2e8f0] pt-2.5">
              <Split className="mt-0.5 size-3.5 shrink-0 text-slate-500" />
              <p className="min-w-0 flex-1 text-[10.5px] leading-relaxed text-slate-600">
                <span className="font-bold text-ink">{itemCount} Menu</span> ({itemsSummary}) total
                tagihan <span className="font-bold text-ink">{formatRupiah(order.total)}</span>
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-ink">
                Pilih Alasan Pembatalan <span className="text-red-500">*</span>
              </p>
              <p className="text-[9px] font-semibold uppercase tracking-[0.04em] text-slate-400">
                SOP Operasional S3
              </p>
            </div>

            <div role="radiogroup" aria-label="Alasan pembatalan" className="mt-2 grid grid-cols-2 gap-2">
              {cancelReasons.map((reason) => {
                const active = selectedReason === reason

                return (
                  <button
                    key={reason}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedReason(reason)}
                    className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-primary bg-primary-soft/25'
                        : 'border-line bg-white hover:border-primary/25'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                        active ? 'border-primary' : 'border-slate-300'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${active ? 'bg-primary' : 'bg-transparent'}`}
                      />
                    </span>
                    <span
                      className={`text-[10.5px] leading-snug ${
                        active ? 'font-bold text-ink' : 'font-medium text-slate-600'
                      }`}
                    >
                      {reason}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cancel-detail" className="text-[11px] font-bold text-ink">
                Keterangan / Alasan Rinci <span className="text-red-500">*</span>
              </label>
              <p className="text-[9.5px] tabular-nums text-slate-400">
                {detail.length} / 300 karakter
              </p>
            </div>
            <textarea
              id="cancel-detail"
              value={detail}
              onChange={(event) => setDetail(event.target.value.slice(0, 300))}
              rows={4}
              placeholder="Contoh: Stok susu dan biji kopi habis setelah batch pesanan siang ini. Pelanggan sudah dikonfirmasi dan menyetujui pembatalan."
              className="mt-2 w-full resize-none rounded-xl border border-line bg-white p-3 text-[11.5px] leading-relaxed text-ink outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <p className="mt-1 text-[9.5px] text-slate-400">
              Wajib diisi 10–300 karakter untuk kebutuhan audit stok shift.
            </p>
          </div>

          <div className="mt-4 flex gap-2.5 rounded-xl border border-[#fde9b8] bg-[#fffbeb] p-3.5">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-[#d9a441]" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-[#b45309]">
                Dampak Persediaan &amp; Kas Otomatis
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-slate-600">
                Stok {itemCount} item pesanan akan otomatis dikembalikan ke sistem persediaan
                inventaris toko tanpa memicu pencatatan pemasukan.
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-[#f1f3f9] px-3 py-2.5 text-[9.5px] text-slate-500">
            <ClipboardList className="size-3.5 shrink-0 text-slate-400" />
            <span>
              Pembatalan dicatat atas nama staf{' '}
              <span className="font-bold text-ink">
                {staffName} ({staffCode})
              </span>{' '}
              • Kasir Utama
            </span>
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-line bg-white text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Kembali / Tutup
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!detailIsValid}
              className="flex h-11 flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-[#dc2626] px-4 text-[11px] font-bold text-white transition hover:bg-[#b91c1c] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              <TriangleAlert className="size-4" />
              Ya, Batalkan Pesanan
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
