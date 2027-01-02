// Готово: растения для магазина.
export type Plant = { id: number; name: string; price: number; icon: string; inStock: boolean };

export const plants: Plant[] = [
  { id: 1, name: "Кактус", price: 350, icon: "🌵", inStock: true },
  { id: 2, name: "Пальма", price: 2400, icon: "🌴", inStock: true },
  { id: 3, name: "Подсолнух", price: 500, icon: "🌻", inStock: false },
  { id: 4, name: "Бамбук", price: 900, icon: "🎍", inStock: true },
  { id: 5, name: "Тюльпан", price: 150, icon: "🌷", inStock: true },
  { id: 6, name: "Сакура", price: 3200, icon: "🌸", inStock: false },
];
