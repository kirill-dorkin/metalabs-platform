// Функции запросов — без React
export type Drink = { id: number; title: string; price: number };

export async function fetchMenu(category: string): Promise<Drink[]> {
  console.log("Запрос: " + category);
  const r = await fetch("/" + category + ".json");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}
