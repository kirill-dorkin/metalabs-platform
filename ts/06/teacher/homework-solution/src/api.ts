import type { Product } from "./types";

export function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.title === "string" &&
    typeof v.price === "number" &&
    typeof v.category === "string" &&
    typeof v.inStock === "boolean"
  );
}

export async function loadJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json() as Promise<T>;
}

export async function loadProducts(): Promise<Product[]> {
  const raw = await loadJSON<unknown>("/products.json");
  if (!Array.isArray(raw)) return [];
  const list = raw.filter(isProduct);
  console.log("Пропущено: " + (raw.length - list.length));
  return list;
}
