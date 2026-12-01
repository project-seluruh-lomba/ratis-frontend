import { AuthError } from './auth'

export type StaffStoreStatus = 'pending' | 'ditolak' | 'aktif' | 'nonaktif'

export type StaffSession = {
  email: string
  name: string
  role: 'STAFF'
  staffRole: string
  storeName: string
  storeStatus: StaffStoreStatus
  loginAt: string
}

type StaffAccount = {
  email: string
  password: string
  name: string
  staffRole: string
  storeName: string
  storeStatus: StaffStoreStatus
}

const SESSION_KEY = 'ratis.staff.session'

// Akun contoh sementara. Nanti diganti autentikasi backend (/auth/login, role STAFF).
const DEMO_STAFF_ACCOUNT: StaffAccount = {
  email: 'tristan.kasir@warungmadura.id',
  password: 'password',
  name: 'Tristan',
  staffRole: 'Kasir & Layanan Pesanan',
  storeName: 'Warung Madura',
  storeStatus: 'aktif',
}

function isStaffStoreStatus(value: unknown): value is StaffStoreStatus {
  return (
    value === 'pending' ||
    value === 'ditolak' ||
    value === 'aktif' ||
    value === 'nonaktif'
  )
}

function parseSession(raw: string | null): StaffSession | null {
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<StaffSession>
    if (typeof parsed.email !== 'string' || typeof parsed.name !== 'string') return null
    if (parsed.role !== 'STAFF') return null

    return {
      email: parsed.email,
      name: parsed.name,
      role: 'STAFF',
      staffRole: typeof parsed.staffRole === 'string' ? parsed.staffRole : 'Staf Toko',
      storeName: typeof parsed.storeName === 'string' ? parsed.storeName : 'Toko Anda',
      storeStatus: isStaffStoreStatus(parsed.storeStatus) ? parsed.storeStatus : 'aktif',
      loginAt: typeof parsed.loginAt === 'string' ? parsed.loginAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function getStaffSession(): StaffSession | null {
  return (
    parseSession(localStorage.getItem(SESSION_KEY)) ||
    parseSession(sessionStorage.getItem(SESSION_KEY))
  )
}

export function saveStaffSession(session: StaffSession, remember: boolean) {
  clearStaffSession()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearStaffSession() {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}

type StaffLoginInput = {
  email: string
  password: string
}

export async function loginStaff({ email, password }: StaffLoginInput): Promise<StaffSession> {
  await new Promise((resolve) => setTimeout(resolve, 900))

  const normalizedEmail = email.trim().toLowerCase()
  const account = DEMO_STAFF_ACCOUNT

  if (account.email !== normalizedEmail || account.password !== password) {
    throw new AuthError('invalid-credentials', 'Email atau kata sandi staf tidak sesuai.')
  }

  if (account.storeStatus === 'nonaktif') {
    throw new AuthError(
      'account-disabled',
      'Akun Anda dinonaktifkan. Hubungi pemilik toko untuk mengaktifkan kembali.',
    )
  }

  return {
    email: account.email,
    name: account.name,
    role: 'STAFF',
    staffRole: account.staffRole,
    storeName: account.storeName,
    storeStatus: account.storeStatus,
    loginAt: new Date().toISOString(),
  }
}
