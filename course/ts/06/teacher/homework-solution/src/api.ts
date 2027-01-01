import type { Bike } from "./types";

export function isBike(value: unknown): value is Bike {
  if (typeof value !== "object" || value === null) return false;
  const b = value as Partial<Bike>;
  return typeof b.id === "number"
    && typeof b.model === "string"
    && typeof b.price === "number"
    && (b.kind === "горный" || b.kind === "городской" || b.kind === "детский");
}

export async function loadBikes(): Promise<Bike[]> {
  const res = await fetch("/bikes.json");
  if (!res.ok) throw new Error("HTTP " + res.status);
  const raw: unknown = await res.json();
  if (!Array.isArray(raw)) return [];
  const good = raw.filter(isBike);
  console.log("Принято: " + good.length + " из " + raw.length);
  return good;
}
