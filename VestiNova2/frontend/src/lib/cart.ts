export interface CartItem {
  listingId: string;
  title: string;
  price: number;
  originalPrice?: number | null;
  image?: string;
  category?: string;
  city?: string;
  sellerName?: string;
  availableQuantity?: number;
  quantity?: number;
}

const CART_STORAGE_KEY = 'vestinova-cart';
const CART_UPDATED_EVENT = 'vestinova-cart-updated';

function notifyCartUpdated() {
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT));
}

export function getCartUpdatedEventName() {
  return CART_UPDATED_EVENT;
}

export function getCartItems(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.listingId === 'string');
  } catch {
    return [];
  }
}

function saveCartItems(items: CartItem[]) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  notifyCartUpdated();
}

export function addToCart(item: CartItem) {
  const current = getCartItems();
  const exists = current.some((entry) => entry.listingId === item.listingId);
  if (exists) return false;
  saveCartItems([item, ...current]);
  return true;
}

export function removeFromCart(listingId: string) {
  const current = getCartItems();
  saveCartItems(current.filter((item) => item.listingId !== listingId));
}

export function clearCart() {
  saveCartItems([]);
}

export function getCartCount() {
  return getCartItems().length;
}
