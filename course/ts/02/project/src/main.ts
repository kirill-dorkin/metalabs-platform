import "./style.css";
import { paint, priceTag, sticker, addPair, showSizes, say } from "./view";

// ▸ 1
interface Colors {
  body: string;
  sole: string;
  stripe: string;
}
const sky: Colors = { body: "royalblue", sole: "white", stripe: "gold" };
paint(sky);
// ◂

// ▸ 2
interface Sneaker {
  readonly id: number;
  name: string;
  price: number;
  colors: Colors;
  badge?: string;
}
function pick(s: Sneaker) {
  paint(s.colors);
  priceTag(s.id, s.name, s.price);
  sticker(s.badge ?? "");
}
const wind: Sneaker = {
  id: 1, name: "Ветер", price: 6900, colors: sky, badge: "Хит",
};
pick(wind);
// ◂

// ▸ 3
const shelf: Sneaker[] = [
  wind,
  {
    id: 2, name: "Лава", price: 8400,
    colors: { body: "tomato", sole: "white", stripe: "black" },
  },
];
shelf.forEach((s) => addPair(s.name, s.colors, () => pick(s)));
// ◂

// ▸ 4
const sizes: Record<string, number> = { "38": 2, "40": 0, "42": 5 };
showSizes(sizes, (size) => say("Осталось пар: " + sizes[size]));
// ◂

// ▸ 5
interface Limited extends Sneaker {
  total: number;
}
const comet: Limited = {
  id: 3, name: "Комета", price: 19900, badge: "Редкая", total: 7,
  colors: { body: "gold", sole: "black", stripe: "white" },
};
addPair(comet.name, comet.colors, () => {
  pick(comet);
  say("Таких пар в мире: " + comet.total);
});
// ◂
