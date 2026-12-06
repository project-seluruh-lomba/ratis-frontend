export type SavedAddress = {
  id: string
  label: string
  detail: string
  kelurahan?: string
  kecamatan?: string
  city?: string
  postalCode?: string
  isDefault?: boolean
}

export const ADDRESS_STORAGE_KEY = 'ratis_customer_addresses'

function toText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function readAddresses(): SavedAddress[] {
  try {
    const raw = localStorage.getItem(ADDRESS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((a: any) => a && typeof a.label === 'string' && typeof a.detail === 'string')
      .map((a: any) => ({
        id: typeof a.id === 'string' ? a.id : crypto.randomUUID(),
        label: a.label,
        detail: a.detail,
        kelurahan: toText(a.kelurahan),
        kecamatan: toText(a.kecamatan),
        city: toText(a.city),
        postalCode: toText(a.postalCode),
        isDefault: Boolean(a.isDefault),
      }))
  } catch {
    return []
  }
}

export function saveAddresses(list: SavedAddress[]): void {
  try {
    localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* noop */
  }
}

export function makeId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return `addr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  }
}

export function formatSavedAddress(address: SavedAddress): string {
  return [address.detail, address.kelurahan, address.kecamatan, address.city, address.postalCode]
    .map((part) => (part ?? '').trim())
    .filter(Boolean)
    .join(', ')
}

export function googleMapsEmbedUrl(address: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`
}

export function googleMapsSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}
