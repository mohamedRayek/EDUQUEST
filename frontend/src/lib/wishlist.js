/** The wishlist lives in the browser until the API grows a wishlist endpoint. */
const KEY = 'eduquest.wishlist';

export function readWishlist() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isSaved(id) {
  return readWishlist().includes(Number(id));
}

export function toggleSaved(id) {
  const list = readWishlist();
  const n = Number(id);
  const next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}
