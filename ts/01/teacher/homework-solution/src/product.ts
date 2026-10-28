type Product = { title: string; price: number; discount: number };

export const product: Product = { title: "Наушники", price: 2500, discount: 10 };

export function getFinalPrice(p: Product): number {
  return p.price - (p.price * p.discount) / 100;
}

export function getCardText(p: Product): string {
  return p.title + " — " + getFinalPrice(p) + " сом";
}

export function shout(p: Product): string {
  return p.title.toUpperCase();
}
