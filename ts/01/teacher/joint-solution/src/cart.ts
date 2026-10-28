export const products = [
  { id: 1, title: "Чай", price: 180 },
  { id: 2, title: "Кофе", price: 250 },
  { id: 3, title: "Какао", price: 220 },
];

export function getTotal(items: { price: number }[]): number {
  let total = 0;
  for (const item of items) {
    total += item.price;
  }
  return total;
}

export function findProduct(id: number) {
  return products.find((p) => p.id === id);
}

export function productTitle(id: number): string {
  return findProduct(id)?.title.toUpperCase() ?? "не найдено";
}
