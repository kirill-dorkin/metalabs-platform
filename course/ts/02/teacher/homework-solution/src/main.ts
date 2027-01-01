// TypeScript #2 · Домашнее задание · Рейсы автовокзала: решение
import type { City, NightTrip, Ticket, Trip } from "./types";

// Шаг 1
const bishkek: City = { name: "Бишкек", region: "Чуйская" };
const osh: City = { name: "Ош", region: "Ошская" };
const naryn: City = { name: "Нарын", region: "Нарынская" };
console.log(naryn.region);

// Шаг 2
const first: Trip = { id: 1, from: bishkek, to: osh, price: 1500, stop: "Токтогул" };
console.log(first.from.name, first.to.name);

// Шаг 3
const trips: Trip[] = [
  first,
  { id: 2, from: bishkek, to: naryn, price: 600 },
  { id: 3, from: bishkek, to: osh, price: 1200 },
];
console.log(trips.length);

// Шаг 4
function describe(t: Trip): string {
  const stop = t.stop ? "остановка: " + t.stop : "без остановок";
  return t.from.name + " - " + t.to.name + ", " + stop;
}
console.log(describe(trips[0]));
console.log(describe(trips[1]));

// Шаг 5
function findTrips(city: string, money: number): Trip[] {
  return trips.filter((t) => t.to.name === city && t.price <= money);
}
console.log(findTrips("Ош", 1200).map((t) => t.id).join(", "));

// Шаг 6
const night: NightTrip = { id: 4, from: bishkek, to: osh, price: 1900, beds: 20 };
console.log(describe(night));
console.log(night.beds);

// Шаг 7
const free: Record<number, number> = { 1: 3, 2: 0 };
console.log(trips.map((t) => t.id + ": " + (free[t.id] ?? 0)).join(", "));

// БОНУС
function sell(places: Record<number, number>, id: number, count: number): Record<number, number> {
  if (places[id] < count) return places;
  const next = { ...places };
  next[id] = next[id] - count;
  return next;
}
const after = sell(free, 1, 3);
console.log(after[1], free[1]);
console.log(sell(free, 2, 1)[2]);

const tickets: Ticket[] = [
  { passenger: "Айдай", trip: first, count: 2 },
  { passenger: "Эмир", trip: night, count: 1 },
];
console.log(tickets.reduce((sum, t) => sum + t.trip.price * t.count, 0));
console.log(tickets.map((t) => t.passenger + ": " + t.trip.to.name + " (" + t.count + ")").join(", "));

const counts: Record<string, number> = {};
trips.forEach((t) => {
  counts[t.to.name] = (counts[t.to.name] ?? 0) + 1;
});
console.log(counts["Ош"], counts["Нарын"]);

// ОТВЕТЫ
// 1) stop?: string может отсутствовать (тип string | undefined), stop: string обязательно.
// 2) readonly запрещает менять поле в коде TypeScript. В JS защиты нет: это проверка до запуска.
// 3) interface, когда поля известны заранее. Record, когда ключи любые, но одного типа: места, остатки, оценки.
