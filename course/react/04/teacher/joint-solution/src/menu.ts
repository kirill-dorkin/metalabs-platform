// Меню готово, этот файл не меняем.
export type Category = "coffee" | "tea" | "dessert";
export type Item = { id: number; title: string; price: number; category: Category };

export const initialMenu: Item[] = [
  { id: 1, title: "Латте", price: 250, category: "coffee" },
  { id: 2, title: "Раф", price: 280, category: "coffee" },
  { id: 3, title: "Зелёный чай", price: 150, category: "tea" },
  { id: 4, title: "Чизкейк", price: 320, category: "dessert" },
  { id: 5, title: "Капучино", price: 230, category: "coffee" },
];
