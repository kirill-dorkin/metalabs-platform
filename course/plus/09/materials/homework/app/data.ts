export type Pizza = { id: string; title: string; price: number; spicy: boolean; about: string };

export const pizzas: Pizza[] = [
  { id: "margarita", title: "Маргарита", price: 450, spicy: false, about: "Томаты, моцарелла, базилик." },
  { id: "diabola", title: "Дьябола", price: 620, spicy: true, about: "Острая колбаса и перец халапеньо." },
  { id: "four-cheese", title: "Четыре сыра", price: 680, spicy: false, about: "Моцарелла, дорблю, чеддер, пармезан." },
  { id: "lagman", title: "Лагман-пицца", price: 590, spicy: true, about: "Говядина, джусай и острый лазджан." },
  { id: "mushroom", title: "Грибная", price: 520, spicy: false, about: "Шампиньоны и сливочный соус." },
];
