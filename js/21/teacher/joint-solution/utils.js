export function formatPrice(price) {
  return price + " сом";
}

export function total(items) {
  return items.reduce((sum, item) => sum + item.price, 0);
}
