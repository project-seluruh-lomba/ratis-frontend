import { AuthError } from './auth'
import { authApi } from './api/services'

export type CustomerSession = {
  email: string
  name: string
  role: 'CUSTOMER'
  loginAt: string
  token: string
  userId: string
  phone: string | null
}

const SESSION_KEY = 'ratis.customer.session'

function parseSession(raw: string | null): CustomerSession | null {
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as Partial<CustomerSession>
    if (typeof parsed.email !== 'string' || typeof parsed.name !== 'string') return null
    if (parsed.role !== 'CUSTOMER') return null
    if (typeof parsed.token !== 'string' || typeof parsed.userId !== 'string') return null

    return {
      email: parsed.email,
      name: parsed.name,
      role: 'CUSTOMER',
      loginAt: typeof parsed.loginAt === 'string' ? parsed.loginAt : new Date().toISOString(),
      token: parsed.token,
      userId: parsed.userId,
      phone: typeof parsed.phone === 'string' ? parsed.phone : null,
    }
  } catch {
    return null
  }
}

export function getCustomerSession(): CustomerSession | null {
  return (
    parseSession(localStorage.getItem(SESSION_KEY)) ||
    parseSession(sessionStorage.getItem(SESSION_KEY))
  )
}

export function getCustomerToken(): string | null {
  return getCustomerSession()?.token ?? null
}

export function saveCustomerSession(session: CustomerSession, remember = true) {
  clearCustomerSession()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearCustomerSession() {
  localStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(SESSION_KEY)
}

function toCustomerSession(result: any): CustomerSession {
  const user = result?.user ?? result
  if (user?.role !== 'CUSTOMER') {
    throw new AuthError('forbidden', 'Akun ini bukan akun pelanggan. Silakan masuk melalui portal yang sesuai.')
  }

  const phone = user?.phone ?? null

  return {
    email: user?.email ?? '',
    name: user?.name ?? '',
    role: 'CUSTOMER',
    loginAt: new Date().toISOString(),
    token: result?.accessToken,
    userId: user?.id,
    phone,
  }
}

export async function loginCustomerWithGoogle(idToken: string): Promise<CustomerSession> {
  try {
    const result = await authApi.googleLogin({ idToken })
    return toCustomerSession(result)
  } catch (error: any) {
    if (error instanceof AuthError) throw error
    const status = error?.response?.status ?? error?.statusCode
    const message =
      error?.userMessage ||
      error?.response?.data?.message ||
      'Gagal masuk dengan Google. Coba lagi.'
    if (status === 401) throw new AuthError('invalid-credentials', message)
    if (status === 403) throw new AuthError('forbidden', message)
    if (status === 429) throw new AuthError('rate-limited', message)
    if (status === undefined || status === null || status >= 500) {
      throw new AuthError('network', 'Gangguan jaringan. Periksa koneksi lalu coba lagi.')
    }
    throw new AuthError('unknown', message)
  }
}

type CustomerLoginInput = {
  email: string
  password: string
}

export async function loginCustomer({ email, password }: CustomerLoginInput): Promise<CustomerSession> {
  try {
    const result = await authApi.login({ email: email.trim().toLowerCase(), password })
    const user = result.user
    if (user.role !== 'CUSTOMER') {
      throw new AuthError('forbidden', 'Akun ini bukan akun pelanggan. Silakan masuk melalui portal yang sesuai.')
    }

    const phone = (user as { phone?: string | null }).phone ?? null

    return {
      email: user.email,
      name: user.name,
      role: 'CUSTOMER',
      loginAt: new Date().toISOString(),
      token: result.accessToken,
      userId: user.id,
      phone,
    }
  } catch (error: any) {
    if (error instanceof AuthError) throw error
    const status = error?.response?.status ?? error?.statusCode
    const message =
      error?.userMessage ||
      error?.response?.data?.message ||
      'Email atau password salah.'
    if (status === 401) throw new AuthError('invalid-credentials', message)
    if (status === 403) {
      const disabled = String(message).toLowerCase().includes('dinonaktifkan')
      throw new AuthError(disabled ? 'account-disabled' : 'forbidden', message)
    }
    if (status === 429) throw new AuthError('rate-limited', message)
    throw new AuthError('unknown', message)
  }
}

export async function requestCustomerPasswordReset(email: string): Promise<void> {
  try {
    await authApi.forgotPassword({ email: email.trim().toLowerCase() })
  } catch (error: any) {
    const status = error?.response?.status ?? error?.statusCode
    if (status === 404 || status === 409) return
    if (status === 400) return
    const message = error?.userMessage || 'Gangguan jaringan. Periksa koneksi lalu coba lagi.'
    if (status === 429) throw new AuthError('rate-limited', message)
    throw new AuthError('network', message)
  }
}

export type CustomerRegisterInput = {
  name: string
  email: string
  phone: string
  password: string
  confirmPassword: string
}

export async function registerCustomer(input: CustomerRegisterInput): Promise<CustomerSession> {
  let result: any
  try {
    result = await authApi.registerCustomer({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      password: input.password,
      confirmPassword: input.confirmPassword,
    })
  } catch (error: any) {
    const status = error?.response?.status ?? error?.statusCode
    const rawMessage = error?.response?.data?.message ?? error?.userMessage ?? 'Pendaftaran gagal.'
    const message = Array.isArray(rawMessage) ? rawMessage.join(' ') : String(rawMessage)
    if (status === 409) throw new AuthError('email-taken', message)
    if (status === 400) throw new AuthError('validation', message)
    if (status === 429) throw new AuthError('rate-limited', message)
    if (status === undefined || status === null || status >= 500) {
      throw new AuthError('network', 'Gangguan jaringan. Periksa koneksi lalu coba lagi.')
    }
    throw new AuthError('unknown', message)
  }

  const user = result?.user ?? result
  const phone = (user?.phone ?? input.phone.trim()) || null

  return {
    email: user?.email ?? input.email.trim().toLowerCase(),
    name: user?.name ?? input.name.trim(),
    role: 'CUSTOMER',
    loginAt: new Date().toISOString(),
    token: result?.accessToken,
    userId: user?.id,
    phone,
  }
}
