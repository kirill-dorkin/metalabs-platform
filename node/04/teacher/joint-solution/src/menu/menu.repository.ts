// Слой данных: только хранить и доставать
export type Drink = { id: number; title: string; price: number };

let drinks: Drink[] = [
  { id: 1, title: "Латте", price: 250 },
  { id: 2, title: "Раф", price: 280 },
  { id: 3, title: "Капучино", price: 230 },
];

export const menuRepository = {
  findAll: () => drinks,
  findById: (id: number) => drinks.find((d) => d.id === id),
  create(data: Omit<Drink, "id">) {
    const drink = { id: Math.max(0, ...drinks.map((d) => d.id)) + 1, ...data };
    drinks = [...drinks, drink];
    return drink;
  },
};
