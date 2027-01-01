// Учебный сервер отеля: отвечает как API на NestJS, только прямо в браузере. Гостей помнит в localStorage, в записи hotel
import { FLOORS } from "./hotel";

type Guest = { name: string; key: string };
const load = (): Record<string, Guest> => JSON.parse(localStorage.getItem("hotel") ?? "{}");

export const journal: { n: number; request: string; status: number }[] = [];

// ключ живёт недолго, бронь (booking) действует всё время
function issue(booking: string, name: string) {
  const key = "K-" + Math.floor(1000 + Math.random() * 9000);
  localStorage.setItem("hotel", JSON.stringify({ ...load(), [booking]: { name, key } }));
  return { name, key, booking };
}

function answer(path: string, init: RequestInit): [number, unknown] {
  const body = JSON.parse(String(init.body ?? "{}"));
  if (path === "/check-in") {
    const name = String(body.name ?? "").trim();
    if (!name) return [400, { message: "Без имени карту не выпишем" }];
    return [201, issue("B-" + Math.floor(100000 + Math.random() * 900000), name)];
  }
  if (path === "/renew") {
    const guest = load()[body.booking];
    return guest ? [200, issue(body.booking, guest.name)] : [401, { message: "Такой брони нет" }];
  }
  const [type, key] = (new Headers(init.headers).get("Authorization") ?? "").split(" ");
  if (type !== "Bearer") return [401, { message: "Покажите карту" }];
  const guest = Object.values(load()).find((g) => g.key === key);
  if (!guest) return [401, { message: "Ключ не читается" }];
  const floor = FLOORS.find((f) => "/floors/" + f.id === path);
  return floor ? [200, { text: guest.name + ", " + floor.text }] : [404, { message: "Такого этажа нет" }];
}

export async function send(path: string, init: RequestInit): Promise<Response> {
  if (path.startsWith("/floors")) await new Promise((done) => setTimeout(done, 300)); // лифт едет
  const [status, data] = answer(path, init);
  journal.push({ n: journal.length + 1, request: (init.method ?? "GET") + " " + path, status });
  window.dispatchEvent(new Event("journal"));
  return new Response(JSON.stringify(data), { status });
}
