// Картины музея: name это рисунок из Art.tsx
export type Name = "stars" | "mona" | "wave" | "scream" | "square" | "ghost";
export type Item = { name: Name; title: string; text: string };

export const art: Item[] = [
  { name: "stars", title: "Звёздная ночь", text: "Иссык-Куль, два часа ночи. В юрте не спят." },
  { name: "mona", title: "Мона Мурка", text: "Улыбается, потому что съела вашу колбасу." },
  { name: "wave", title: "Большая волна", text: "Утка думала, что это обычная ванна." },
  { name: "scream", title: "Крик", text: "Остался один процент, а розетка дома." },
  { name: "square", title: "Чёрный квадрат", text: "Сто лет притворялся, что просто висит." },
  { name: "ghost", title: "Призрак", text: "Минуту назад был здесь." },
];

export const lights = ["день", "вечер", "ночь", "дискотека"];
