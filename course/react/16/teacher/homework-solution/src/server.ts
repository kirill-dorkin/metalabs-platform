// ═══ Учебный «сервер» магазина — готовый файл, НЕ трогаем ═══
// Отвечает с задержкой, хранит данные в localStorage, печатает запросы.
// Товар с id 1 удалить нельзя: «по нему есть заказы».

export type Product = { id: number; title: string; price: number };
export type Stats = { count: number; total: number };

const KEY = "server-products";
const DELAY = 200;
const seed: Product[] = [
  { id: 1, title: "Наушники", price: 2500 },
  { id: 2, title: "Лампа", price: 900 },
  { id: 3, title: "Uno", price: 450 },
];

const load = (): Product[] => JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(seed));
const save = (list: Product[]) => localStorage.setItem(KEY, JSON.stringify(list));
const wait = <T>(fn: () => T) => new Promise<T>((ok, fail) => setTimeout(() => { try { ok(fn()); } catch (e) { fail(e); } }, DELAY));

export function getProducts() {
  console.log("Сервер: GET /products");
  return wait(() => load());
}

export function getStats() {
  console.log("Сервер: GET /stats");
  return wait((): Stats => {
    const list = load();
    return { count: list.length, total: list.reduce((s, p) => s + p.price, 0) };
  });
}

export function createProduct(data: { title: string; price: number }) {
  console.log("Сервер: POST /products");
  return wait(() => {
    if (data.title.trim().length < 2) throw new Error("Название слишком короткое");
    if (!(data.price > 0)) throw new Error("Цена должна быть больше 0");
    const list = load();
    const p = { id: Math.max(0, ...list.map((x) => x.id)) + 1, title: data.title.trim(), price: data.price };
    save([...list, p]);
    return p;
  });
}

export function updatePrice(data: { id: number; price: number }) {
  console.log("Сервер: PATCH /products/" + data.id);
  return wait(() => {
    const list = load().map((p) => (p.id === data.id ? { ...p, price: data.price } : p));
    save(list);
    return list.find((p) => p.id === data.id)!;
  });
}

export function deleteProduct(id: number) {
  console.log("Сервер: DELETE /products/" + id);
  return wait(() => {
    if (id === 1) throw new Error("Нельзя удалить: по товару есть заказы");
    save(load().filter((p) => p.id !== id));
    return id;
  });
}
