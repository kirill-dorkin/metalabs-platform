// Готовый файл: заявки лежат в orders.json. Удалите его, чтобы начать с чистого листа.
import { readFile, writeFile } from "node:fs/promises";

export type Order = { id: number; model: string; problem: string; ready: boolean };

export async function readOrders(): Promise<Order[]> {
  try {
    return JSON.parse(await readFile("orders.json", "utf8"));
  } catch {
    return [{ id: 1, model: "Samsung A15", problem: "Разбит экран, звук есть", ready: false }];
  }
}

const save = (orders: Order[]) => writeFile("orders.json", JSON.stringify(orders, null, 2));

// новая заявка в конец списка; возвращает её вместе с номером
export async function addOrder(model: string, problem: string): Promise<Order> {
  const orders = await readOrders();
  const order = { id: orders.length + 1, model, problem, ready: false };
  await save([...orders, order]);
  return order;
}

// телефон готов: у заявки с этим номером ready станет true
export async function markReady(id: number) {
  const orders = await readOrders();
  await save(orders.map((order) => (order.id === id ? { ...order, ready: true } : order)));
}
