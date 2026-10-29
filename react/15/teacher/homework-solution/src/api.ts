// Функции запросов
export type Category = { id: string; title: string };
export type Product = { id: number; title: string; price: number };
export type Details = { id: number; specs: string[] };

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

export function fetchCategories() {
  console.log("Запрос: categories");
  return getJson<Category[]>("/categories.json");
}

export function fetchProducts(cat: string) {
  console.log("Запрос: products " + cat);
  return getJson<Product[]>("/products/" + cat + ".json");
}

export function fetchDetails(id: number) {
  console.log("Запрос: details " + id);
  return getJson<Details>("/details/" + id + ".json");
}
