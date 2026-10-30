// Карточка товара на JavaScript. Переименуйте в product.ts —
// TypeScript найдёт 3 ошибки (шаг 8 в main.ts).

export const product = { title: "Наушники", price: 2500, discount: "10" };

export function getFinalPrice(p) {
  return p.price - (p.price * p.discount) / 100;
}

export function getCardText(p) {
  return p.titel + " — " + getFinalPrice(p) + " сом";
}

export function shout(p) {
  return p.title.toUppercase();
}
