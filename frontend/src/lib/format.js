export function money(value, currency = 'EGP') {
  const n = Number(value);
  if (!Number.isFinite(n)) return `0 ${currency}`;
  const rounded = Number.isInteger(n) ? n : n.toFixed(2);
  return `${rounded} ${currency}`;
}

export function durationText(hours) {
  const n = Number(hours);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `${n % 1 === 0 ? n : n.toFixed(1)} hours`;
}

export function initials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function levelText(level) {
  const map = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
  return map[level] || (level ? `Level ${level}` : null);
}

/** Discounted price, or the plain price when there is no discount. */
export function priceOf(course) {
  const price = Number(course?.price ?? 0);
  const discount = Number(course?.discount ?? 0);
  if (discount > 0 && discount < price) {
    return { now: price - discount, was: price, hasDiscount: true };
  }
  return { now: price, was: null, hasDiscount: false };
}

export function studentLabel(count) {
  const n = Number(count) || 0;
  if (n >= 1000) {
    const k = n / 1000;
    return `${k >= 100 ? Math.round(k) : k.toFixed(1)}K students`;
  }
  return `${n} students`;
}

/** A readable reason from a failed request; never the string "null". */
export function reason(err) {
  const raw = err && err.message != null ? String(err.message) : '';
  const clean = raw.replace(/^Request failed \(\d+\)\.?$/, '');
  if (clean && clean !== 'null' && clean !== 'undefined') return clean;
  return 'the request failed';
}
