// TypeScript #4 · Домашнее задание · Утилиты каталога — решение
interface Product { id: number; title: string; price: number; rating: number }
const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, rating: 4.7 },
  { id: 2, title: "Чайник", price: 1800, rating: 4.2 },
  { id: 3, title: "Колонка", price: 3200, rating: 4.9 },
  { id: 4, title: "Лампа", price: 900, rating: 3.8 },
];
const users = [{ id: 1, name: "Айдай" }];

type Predicate<T> = (item: T) => boolean;
function myFilter<T>(items: T[], test: Predicate<T>): T[] {
  const out: T[] = [];
  for (const item of items) if (test(item)) out.push(item);
  return out;
}
console.log(myFilter(products, (p) => p.rating >= 4.5).map((p) => p.title).join(", "));

function myMap<T, R>(items: T[], fn: (item: T) => R): R[] {
  const out: R[] = [];
  for (const item of items) out.push(fn(item));
  return out;
}
console.log(myMap(products, (p) => p.price).join(", "));
console.log(myMap([1, 2, 3], (n) => "#" + n).join(" "));

function findById<T extends { id: number }>(items: T[], id: number): T | undefined {
  return items.find((item) => item.id === id);
}
console.log(findById(products, 3)?.title);
console.log(findById(users, 9)?.name ?? "нет такого");

function updateItem<T extends { id: number }>(items: T[], id: number, changes: Partial<T>): T[] {
  return items.map((item) => (item.id === id ? { ...item, ...changes } : item));
}
const updated = updateItem(products, 2, { price: 1500 });
console.log(updated[1].price, products[1].price);
console.log(updateItem(products, 99, { price: 1 }).every((p, i) => p === products[i]));
console.log(updateItem<Product>([], 1, {}).length);

type ProductForm = Omit<Product, "id">;
function createProduct(form: ProductForm): Product {
  return { id: products.length + 1, ...form };
}
const thermos = createProduct({ title: "Термос", price: 1200, rating: 4.5 });
console.log(thermos.id, thermos.title);

type Preview = Pick<Product, "title" | "price">;
function toPreview(p: Product): Preview {
  return { title: p.title, price: p.price };
}
console.log(JSON.stringify(toPreview(products[3])));

// ОТВЕТЫ
// 1) any теряет тип и выключает проверки; <T> сохраняет тип аргумента — подсказки и ошибки работают.
// 2) Без ограничения про T ничего не известно, поле id брать нельзя; extends обещает, что id есть.
// 3) Partial — все поля необязательные, Pick — только выбранные поля, Omit — все, кроме указанных.
