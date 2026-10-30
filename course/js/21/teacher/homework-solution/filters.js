export function byCategory(list, category) {
  return list.filter((p) => p.category === category);
}

export function cheaperThan(list, max) {
  return list.filter((p) => p.price < max);
}
