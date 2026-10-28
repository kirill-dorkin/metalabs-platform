export function addToCart(cart, product) {
  return [...cart, product];
}

export function cartTotal(cart) {
  return cart.reduce((sum, p) => sum + p.price, 0);
}
