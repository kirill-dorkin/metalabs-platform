// ═══ Учебный «сервер» — готовый файл, НЕ трогаем ═══
// Ведёт себя как настоящий API: отвечает с задержкой, хранит данные
// (в localStorage — переживают F5) и печатает каждый запрос в консоль.

export type Item = { id: number; title: string; bought: boolean };

const KEY = "server-items";
const DELAY = 200;
const seed: Item[] = [
  { id: 1, title: "Хлеб", bought: false },
  { id: 2, title: "Молоко", bought: false },
];

const load = (): Item[] => JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(seed));
const save = (items: Item[]) => localStorage.setItem(KEY, JSON.stringify(items));
const wait = <T>(fn: () => T) => new Promise<T>((ok, fail) => setTimeout(() => { try { ok(fn()); } catch (e) { fail(e); } }, DELAY));

export function getItems() {
  console.log("Сервер: GET /items");
  return wait(() => load());
}

export function addItem(title: string) {
  console.log("Сервер: POST /items");
  return wait(() => {
    if (!title.trim()) throw new Error("Пустое название");
    const items = load();
    const item = { id: Math.max(0, ...items.map((i) => i.id)) + 1, title: title.trim(), bought: false };
    save([...items, item]);
    return item;
  });
}

export function toggleItem(id: number) {
  console.log("Сервер: PATCH /items/" + id);
  return wait(() => {
    const items = load().map((i) => (i.id === id ? { ...i, bought: !i.bought } : i));
    save(items);
    return items.find((i) => i.id === id)!;
  });
}

export function deleteItem(id: number) {
  console.log("Сервер: DELETE /items/" + id);
  return wait(() => {
    save(load().filter((i) => i.id !== id));
    return id;
  });
}
