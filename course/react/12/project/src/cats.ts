// Участники. Впишите своих котов: имя, характер и цвета
export type CatInfo = {
  id: string;
  name: string;
  about: string;
  fur: string; // цвет шерсти
  dark: string; // цвет полосок и пятен
  eyes: string; // цвет глаз и рта
  back: string; // цвет карточки
  look: "stripes" | "patch" | "mask" | "plain";
};

export const cats: CatInfo[] = [
  { id: "barsik", name: "Барсик", about: "спит 20 часов в день", fur: "#f59e3f", dark: "#b85c12", eyes: "#1b1440", back: "#8fd6ff", look: "stripes" },
  { id: "murka", name: "Мурка", about: "будит всех в пять утра", fur: "#fffaf2", dark: "#e8873a", eyes: "#1b1440", back: "#ff8fb0", look: "patch" },
  { id: "ugolek", name: "Уголёк", about: "боится пылесоса", fur: "#3b3a4a", dark: "#25242f", eyes: "#ffffff", back: "#ffd84d", look: "plain" },
  { id: "tuman", name: "Туман", about: "сидит в любой коробке", fur: "#aab4c5", dark: "#6c7890", eyes: "#1b1440", back: "#ffab73", look: "stripes" },
  { id: "simba", name: "Симба", about: "ворует котлеты", fur: "#f3dfc1", dark: "#6b4a36", eyes: "#ffffff", back: "#8fe3a5", look: "mask" },
  { id: "airan", name: "Айран", about: "смотрит в пустую стену", fur: "#ffffff", dark: "#d5dbe8", eyes: "#1b1440", back: "#c3a6ff", look: "plain" },
];
