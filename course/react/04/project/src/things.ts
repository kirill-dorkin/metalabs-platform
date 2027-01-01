// Вещи для похода. Сюда можно добавить свою: новый id, значок, название и вес
export type Thing = { id: number; icon: string; title: string; kg: number; packed: boolean };

export const allThings: Thing[] = [
  { id: 1, icon: "🍉", title: "Арбуз", kg: 8, packed: false },
  { id: 2, icon: "⛺", title: "Палатка", kg: 4, packed: false },
  { id: 3, icon: "🥟", title: "Самса", kg: 1, packed: false },
  { id: 4, icon: "🐑", title: "Баран", kg: 30, packed: false },
  { id: 5, icon: "💧", title: "Вода", kg: 2, packed: false },
  { id: 6, icon: "🎸", title: "Гитара", kg: 5, packed: false },
  { id: 7, icon: "📷", title: "Камера", kg: 1, packed: false },
  { id: 8, icon: "🛌", title: "Спальник", kg: 3, packed: false },
];
