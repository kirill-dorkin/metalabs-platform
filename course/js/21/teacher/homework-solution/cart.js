export function addToCart(cart, product) {
  return [...cart, product];
}

export function total(items) {
  return items.reduce((sum, p) => sum + p.price, 0);
}

export function removeFromCart(cart, id) {
  return cart.filter((p) => p.id !== id);
}
