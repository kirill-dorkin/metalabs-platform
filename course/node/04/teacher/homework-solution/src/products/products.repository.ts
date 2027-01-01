// Хранилище товаров: готовый файл, не меняйте. Асинхронное, как база данных:
// каждый метод возвращает Promise, результата ждут через await.
export type Product = { id: number; title: string; price: number; stock: number };

let products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, stock: 5 },
  { id: 2, title: "Лампа", price: 900, stock: 2 },
  { id: 3, title: "Uno", price: 450, stock: 10 },
];

const later = <T>(value: T) => new Promise<T>((ok) => setTimeout(() => ok(value), 5));

export const productsRepository = {
  findAll: () => later(products),
  findById: (id: number) => later(products.find((p) => p.id === id)),
  // delta это на сколько изменить остаток: -2 убавит, 2 прибавит
  changeStock: (id: number, delta: number) => {
    products = products.map((p) => (p.id === id ? { ...p, stock: p.stock + delta } : p));
    return later(products.find((p) => p.id === id));
  },
};
