// ═══ Готовый файл, НЕ трогаем ═══
// Учебный «сервер» прямо в браузере. Ведёт себя как настоящий API из блока 4:
// отвечает с задержкой, хранит данные в localStorage (переживают F5), проверяет права,
// бросает ApiError с кодом (401, 403, 404, 409) и печатает каждый запрос в консоль.
// Раз в 40 секунд «приходит» новый заказ от гостя — доска оживает сама.
// Начать с чистых данных: в консоли браузера zernoReset()

import { ApiError, type Order, type OrderStatus, type Product, type Session, type Stats, type User } from "./types";

const KEY = "zerno-fake-db-v1";
const DELAY = 300;
const NEW_ORDER_EVERY = 40_000;

const PRODUCTS: Product[] = [
  { id: 1, title: "Эспрессо", category: "coffee", price: 120, size: "30 мл", image: "/img/espresso.svg", available: true },
  { id: 2, title: "Капучино", category: "coffee", price: 190, size: "300 мл", image: "/img/cappuccino.svg", available: true },
  { id: 3, title: "Флэт уайт", category: "coffee", price: 210, size: "200 мл", image: "/img/flat-white.svg", available: true },
  { id: 4, title: "Латте", category: "coffee", price: 200, size: "350 мл", image: "/img/latte.svg", available: true },
  { id: 5, title: "Раф карамельный", category: "coffee", price: 240, size: "350 мл", image: "/img/raf.svg", available: true },
  { id: 6, title: "Айс-латте", category: "coffee", price: 220, size: "400 мл", image: "/img/iced-latte.svg", available: false },
  { id: 7, title: "Матча-латте", category: "notcoffee", price: 260, size: "350 мл", image: "/img/matcha.svg", available: true },
  { id: 8, title: "Какао с маршмеллоу", category: "notcoffee", price: 200, size: "300 мл", image: "/img/cocoa.svg", available: true },
  { id: 9, title: "Облепиховый чай", category: "notcoffee", price: 180, size: "400 мл", image: "/img/sea-buckthorn.svg", available: true },
  { id: 10, title: "Круассан", category: "desserts", price: 150, size: "80 г", image: "/img/croissant.svg", available: true },
  { id: 11, title: "Чизкейк «Вишня»", category: "desserts", price: 260, size: "140 г", image: "/img/cheesecake.svg", available: true },
  { id: 12, title: "Печенье с шоколадом", category: "desserts", price: 120, size: "2 шт", image: "/img/cookies.svg", available: true },
  { id: 13, title: "Зерно «Эфиопия»", category: "beans", price: 890, size: "250 г", image: "/img/beans-ethiopia.svg", available: true },
  { id: 14, title: "Зерно «Колумбия»", category: "beans", price: 850, size: "250 г", image: "/img/beans-colombia.svg", available: true },
];

// Учебные сотрудники (пароли — только для учебного сервера)
const USERS: (User & { password: string })[] = [
  { id: 1, name: "Айпери", email: "barista@zerno.kg", role: "barista", password: "zerno123" },
  { id: 2, name: "Тимур", email: "admin@zerno.kg", role: "admin", password: "admin123" },
];

const GUESTS = [
  ["Айпери", "+996 700 123 456"], ["Тимур", "+996 555 210 330"], ["Мээрим", "+996 777 450 120"], ["Бакыт", "+996 701 909 808"],
  ["Алина", "+996 550 111 222"], ["Нурлан", "+996 708 333 444"], ["Жанара", "+996 772 765 432"], ["Эмир", "+996 500 246 810"],
];
const COMMENTS = ["", "", "", "Без сахара, пожалуйста", "На овсяном молоке", "Позвоните, как будет готово", ""];
const ADDRESSES = ["ул. Токтогула, 125, кв. 14", "пр. Чуй, 155, офис 302", "ул. Ахунбаева, 90"];

type Db = { products: Product[]; orders: Order[]; nextId: number; nextNumber: number; lastGuestAt: number };

let seed = 7;
const rand = (n: number) => {
  seed = (seed * 16807) % 2147483647;
  return seed % n;
};

function makeOrder(db: Db, status: OrderStatus, minutesAgo: number): Order {
  const [name, phone] = GUESTS[rand(GUESTS.length)];
  const count = 1 + rand(3);
  const items = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const p = PRODUCTS[rand(12)]; // без зерна — его берут редко
    items.set(p.id, (items.get(p.id) ?? 0) + 1 + (rand(4) === 0 ? 1 : 0));
  }
  const delivery = rand(3) === 0 ? "delivery" : "pickup";
  const lines = [...items].map(([productId, qty]) => {
    const p = PRODUCTS.find((x) => x.id === productId)!;
    return { productId, title: p.title, qty, price: p.price };
  });
  return {
    id: db.nextId++,
    number: db.nextNumber++,
    customer: { name, phone },
    delivery,
    address: delivery === "delivery" ? ADDRESSES[rand(ADDRESSES.length)] : null,
    comment: COMMENTS[rand(COMMENTS.length)],
    items: lines,
    total: lines.reduce((s, l) => s + l.qty * l.price, 0),
    status,
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  };
}

function fresh(): Db {
  seed = 7;
  const db: Db = { products: structuredClone(PRODUCTS), orders: [], nextId: 1, nextNumber: 2501, lastGuestAt: Date.now() };
  const plan: [OrderStatus, number][] = [
    ["done", 95], ["done", 80], ["canceled", 70], ["done", 55], ["ready", 18], ["cooking", 11], ["cooking", 7], ["new", 4], ["new", 2], ["new", 1],
  ];
  for (const [status, ago] of plan) db.orders.push(makeOrder(db, status, ago));
  return db;
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    /* повреждённые данные — начинаем заново */
  }
  return fresh();
}

const save = (db: Db) => localStorage.setItem(KEY, JSON.stringify(db));

// Ответ «по сети»: задержка, лог, копия данных (как JSON с настоящего сервера)
function respond<T>(label: string, fn: (db: Db) => T): Promise<T> {
  console.log("Сервер:", label);
  return new Promise((ok, fail) =>
    setTimeout(() => {
      try {
        const db = load();
        const result = fn(db);
        save(db);
        ok(structuredClone(result));
      } catch (e) {
        console.warn("Сервер ответил ошибкой:", e instanceof ApiError ? `${e.status} ${e.message}` : e);
        fail(e);
      }
    }, DELAY),
  );
}

let token: string | null = null;
export function setToken(t: string | null) {
  token = t;
}

function currentUser(): User | null {
  const id = Number(token?.replace("fake-token-", ""));
  const u = USERS.find((x) => x.id === id);
  return u ? { id: u.id, name: u.name, email: u.email, role: u.role } : null;
}

const MOVES: Record<OrderStatus, OrderStatus[]> = {
  new: ["cooking", "canceled"],
  cooking: ["ready", "canceled"],
  ready: ["done"],
  done: [],
  canceled: [],
};

const sameDay = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export const fakeApi = {
  login(email: string, password: string): Promise<Session> {
    return respond("POST /auth/login", () => {
      const u = USERS.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
      if (!u) throw new ApiError(401, "Неверная почта или пароль");
      return { token: `fake-token-${u.id}`, user: { id: u.id, name: u.name, email: u.email, role: u.role } };
    });
  },

  me(): Promise<User> {
    return respond("GET /auth/me", () => {
      const u = currentUser();
      if (!u) throw new ApiError(401, "Нужно войти");
      return u;
    });
  },

  getOrders(): Promise<Order[]> {
    return respond("GET /orders", (db) => {
      if (Date.now() - db.lastGuestAt > NEW_ORDER_EVERY) {
        seed = Date.now() % 2147483646 || 1;
        db.orders.push(makeOrder(db, "new", 0));
        db.lastGuestAt = Date.now();
      }
      return db.orders.filter((o) => sameDay(o.createdAt) || !["done", "canceled"].includes(o.status));
    });
  },

  getOrder(id: number): Promise<Order> {
    return respond(`GET /orders/${id}`, (db) => {
      const o = db.orders.find((x) => x.id === id);
      if (!o) throw new ApiError(404, `Заказ ${id} не найден`);
      return o;
    });
  },

  setOrderStatus(id: number, status: OrderStatus): Promise<Order> {
    return respond(`PATCH /orders/${id}/status`, (db) => {
      const o = db.orders.find((x) => x.id === id);
      if (!o) throw new ApiError(404, `Заказ ${id} не найден`);
      if (!MOVES[o.status].includes(status)) throw new ApiError(409, "Заказ уже в другом статусе — обновите доску");
      o.status = status;
      return o;
    });
  },

  getProducts(): Promise<Product[]> {
    return respond("GET /products", (db) => db.products);
  },

  setProductAvailable(id: number, available: boolean): Promise<Product> {
    return respond(`PATCH /products/${id}`, (db) => {
      const p = db.products.find((x) => x.id === id);
      if (!p) throw new ApiError(404, `Позиция ${id} не найдена`);
      p.available = available;
      return p;
    });
  },

  getStats(): Promise<Stats> {
    return respond("GET /stats/today", (db) => {
      const u = currentUser();
      if (!u) throw new ApiError(401, "Нужно войти");
      if (u.role !== "admin") throw new ApiError(403, "Статистика — только для администратора");
      const today = db.orders.filter((o) => sameDay(o.createdAt));
      const paid = today.filter((o) => o.status !== "canceled");
      const revenue = paid.reduce((s, o) => s + o.total, 0);
      const counts = new Map<string, number>();
      for (const o of paid) for (const i of o.items) counts.set(i.title, (counts.get(i.title) ?? 0) + i.qty);
      const byStatus = { new: 0, cooking: 0, ready: 0, done: 0, canceled: 0 };
      for (const o of today) byStatus[o.status]++;
      return {
        orders: paid.length,
        revenue,
        avgCheck: paid.length ? Math.round(revenue / paid.length) : 0,
        top: [...counts].map(([title, qty]) => ({ title, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5),
        byStatus,
      };
    });
  },
};

// В консоли браузера: zernoReset() — вернуть учебные данные к началу
(globalThis as { zernoReset?: () => void }).zernoReset = () => {
  localStorage.removeItem(KEY);
  location.reload();
};
