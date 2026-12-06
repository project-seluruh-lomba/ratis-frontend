export const CART_STORAGE_KEY = 'ratis_cart_v1'

function countItemsInGroup(group: any): number {
  const items: any[] = Array.isArray(group?.items) ? group.items : []
  return items.reduce((sum: number, item: any) => {
    const qty = typeof item?.quantity === 'number' ? item.quantity : typeof item?.qty === 'number' ? item.qty : 1
    return sum + (Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1)
  }, 0)
}

export function countCartItems(parsed: any): number {
  if (!parsed) return 0

  if (Array.isArray(parsed)) {
    return parsed.reduce((sum: number, group: any) => sum + countItemsInGroup(group), 0)
  }

  if (typeof parsed !== 'object') return 0

  if (Array.isArray(parsed.shops)) {
    return parsed.shops.reduce((sum: number, group: any) => sum + countItemsInGroup(group), 0)
  }

  if (parsed.shops && typeof parsed.shops === 'object') {
    return (Object.values(parsed.shops) as any[]).reduce((sum: number, group: any) => sum + countItemsInGroup(group), 0)
  }

  if (Array.isArray(parsed.items)) {
    return countItemsInGroup(parsed)
  }

  return (Object.values(parsed) as any[]).reduce((sum: number, group: any) => sum + countItemsInGroup(group), 0)
}

export type CartItem = {
  productId: string
  name: string
  price: number
  quantity: number
  imageUrl?: string | null
  stockUnit?: string | null
  stock?: number | null
}

export type CartShopGroup = {
  shopSlug: string
  shopName: string
  items: CartItem[]
}

export const CART_CHANGE_EVENT = 'ratis-cart-change'

export function readCart(): CartShopGroup[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    const source = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.shops) ? parsed.shops : []
    return source
      .map((group: any) => ({
        shopSlug: typeof group?.shopSlug === 'string' ? group.shopSlug : '',
        shopName: typeof group?.shopName === 'string' ? group.shopName : '',
        items: Array.isArray(group?.items) ? group.items : [],
      }))
      .filter((group: CartShopGroup) => group.shopSlug)
  } catch {
    return []
  }
}

export function addToCart(shopSlug: string, shopName: string, item: Omit<CartItem, 'quantity'>, quantity = 1): void {
  const qty = Math.max(1, Math.floor(quantity))
  const groups = readCart()
  const group = groups.find((g) => g.shopSlug === shopSlug)
  if (!group) {
    groups.push({ shopSlug, shopName, items: [{ ...item, quantity: qty }] })
  } else {
    const existing = group.items.find((i) => i.productId === item.productId)
    if (existing) existing.quantity += qty
    else group.items.push({ ...item, quantity: qty })
  }
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ shops: groups }))
  } catch {
    return
  }
  window.dispatchEvent(new Event(CART_CHANGE_EVENT))
}

export function saveCart(groups: CartShopGroup[]): void {
  const cleaned = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => i.quantity > 0) }))
    .filter((g) => g.items.length > 0)
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ shops: cleaned }))
  } catch {
    return
  }
  window.dispatchEvent(new Event(CART_CHANGE_EVENT))
}

export function setCartItemQuantity(shopSlug: string, productId: string, quantity: number): void {
  const groups = readCart()
  const group = groups.find((g) => g.shopSlug === shopSlug)
  if (!group) return
  const item = group.items.find((i) => i.productId === productId)
  if (!item) return
  item.quantity = Math.max(1, Math.floor(quantity))
  saveCart(groups)
}

export function removeCartItem(shopSlug: string, productId: string): void {
  const groups = readCart()
    .map((g) => (g.shopSlug === shopSlug ? { ...g, items: g.items.filter((i) => i.productId !== productId) } : g))
    .filter((g) => g.items.length > 0)
  saveCart(groups)
}

export function clearShopCart(shopSlug: string): void {
  saveCart(readCart().filter((g) => g.shopSlug !== shopSlug))
}

export function getCartItemCount(): number {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return 0
    return countCartItems(JSON.parse(raw))
  } catch {
    return 0
  }
}
