export function byCategory(list, category) {
  return list.filter((p) => p.category === category);
}

export function upTo(list, max) {
  return list.filter((p) => p.price <= max);
}

// ── БОНУС ──
export function search(list, text) {
  return list.filter((p) => p.title.toLowerCase().includes(text.toLowerCase()));
}
