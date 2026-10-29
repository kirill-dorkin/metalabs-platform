// Слой данных товаров — готовый файл. АСИНХРОННЫЙ — как настоящая база:
// каждый метод возвращает Promise (await).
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
  changeStock: (id: number, delta: number) => {
    products = products.map((p) => (p.id === id ? { ...p, stock: p.stock + delta } : p));
    return later(products.find((p) => p.id === id));
  },
};
