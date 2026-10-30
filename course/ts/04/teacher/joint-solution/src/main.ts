// TypeScript #4 · Вместе · Утилиты каталога — решение
interface Product { id: number; title: string; price: number; category: string }
const products: Product[] = [
  { id: 1, title: "Uno", price: 450, category: "игры" },
  { id: 2, title: "Шахматы", price: 1800, category: "игры" },
  { id: 3, title: "Дюна", price: 900, category: "книги" },
  { id: 4, title: "Блокнот", price: 250, category: "канцтовары" },
];

type PriceFormatter = (price: number) => string;
const som: PriceFormatter = (p) => p + " сом";
console.log(som(450));

function logTitle(p: Product): void {
  console.log("Товар: " + p.title);
}
logTitle(products[0]);

function countBy(items: Product[], test: (p: Product) => boolean): number {
  let count = 0;
  for (const p of items) if (test(p)) count++;
  return count;
}
console.log(countBy(products, (p) => p.price < 1000));

function first<T>(items: T[]): T | undefined {
  return items[0];
}
console.log(first(products)?.title, first([10, 20]));

function filterBy<T>(items: T[], test: (item: T) => boolean): T[] {
  const result: T[] = [];
  for (const item of items) if (test(item)) result.push(item);
  return result;
}
console.log(filterBy(products, (p) => p.category === "игры").map((p) => p.title).join(", "));

function sortBy<T>(items: T[], key: keyof T): T[] {
  return [...items].sort((a, b) => (a[key] < b[key] ? -1 : 1));
}
console.log(sortBy(products, "price").map((p) => p.title).join(", "));

function groupBy<T>(items: T[], key: keyof T): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const item of items) {
    const k = String(item[key]);
    groups[k] = [...(groups[k] ?? []), item];
  }
  return groups;
}
console.log(Object.keys(groupBy(products, "category")).join(", "));

type NewProduct = Omit<Product, "id">;
function addProduct(list: Product[], data: NewProduct): Product[] {
  const id = Math.max(0, ...list.map((p) => p.id)) + 1;
  return [...list, { id, ...data }];
}
const next = addProduct(products, { title: "Пазл", price: 650, category: "игры" });
const added = next[next.length - 1];
console.log(added.id, added.title);
