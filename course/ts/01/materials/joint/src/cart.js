// Корзина из курса JavaScript. В ней 3 ошибки, которые JS не замечает.
// Задание — в main.ts (шаг 5): переименуйте файл в cart.ts.

export const products = [
  { id: 1, title: "Чай", price: 180 },
  { id: 2, title: "Кофе", price: "250" },
  { id: 3, title: "Какао", price: 220 },
];

export function getTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.prise;
  }
  return total;
}

export function findProduct(id) {
  return products.find((p) => p.id === id);
}

export function productTitle(id) {
  return findProduct(id).title.toUppercase();
}
