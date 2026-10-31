// ═══ Готовый файл, НЕ трогаем ═══
// Типы данных кабинета. Это и есть КОНТРАКТ API: в блоке 4 ваш сервер на NestJS
// будет отдавать ровно такие объекты (таблица адресов — в src/api/http.ts).

export type Category = "coffee" | "notcoffee" | "desserts" | "beans";

export type Product = {
  id: number;
  title: string;
  category: Category;
  price: number; // сом
  size: string; // «300 мл», «80 г»
  image: string; // путь от корня сайта: /img/latte.svg
  available: boolean; // false — в стоп-листе, гости не могут заказать
};

export type OrderStatus = "new" | "cooking" | "ready" | "done" | "canceled";

export type OrderItem = {
  productId: number;
  title: string;
  qty: number;
  price: number; // цена за штуку на момент заказа
};

export type Order = {
  id: number;
  number: number; // номер для гостя: «Заказ №2504»
  customer: { name: string; phone: string };
  delivery: "pickup" | "delivery";
  address: string | null; // только для доставки
  comment: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: string; // ISO-строка: "2026-11-07T08:15:00.000Z"
};

export type Role = "barista" | "admin";

export type User = { id: number; name: string; email: string; role: Role };

export type Session = { token: string; user: User };

export type Stats = {
  orders: number; // заказов за сегодня, без отменённых
  revenue: number; // выручка, сом
  avgCheck: number; // средний чек, сом (целое)
  top: { title: string; qty: number }[]; // 5 самых продаваемых позиций
  byStatus: Record<OrderStatus, number>;
};

// Ошибка API: status — HTTP-код (401, 403, 404, 409…), message — текст для человека.
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Подписи для интерфейса
export const STATUS_TITLES: Record<OrderStatus, string> = {
  new: "Новые",
  cooking: "Готовятся",
  ready: "Готовы",
  done: "Выданы",
  canceled: "Отменены",
};

export const CATEGORY_TITLES: Record<Category, string> = {
  coffee: "Кофе",
  notcoffee: "Не кофе",
  desserts: "Десерты",
  beans: "Зерно домой",
};

// Статус одного заказа — для страницы заказа
export const STATUS_ONE: Record<OrderStatus, string> = {
  new: "новый",
  cooking: "готовится",
  ready: "готов",
  done: "выдан",
  canceled: "отменён",
};

// Какой статус следующий — и что написать на кнопке
export const NEXT_STATUS: Partial<Record<OrderStatus, { to: OrderStatus; action: string }>> = {
  new: { to: "cooking", action: "Начать готовить" },
  cooking: { to: "ready", action: "Готово" },
  ready: { to: "done", action: "Выдан гостю" },
};
