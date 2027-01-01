// Готовая часть: типы и списки. Добавляйте сюда свои игры и еду.

// есть у любой вещи: игры, еды, фильма
export interface Item { emoji: string; title: string }

export interface Game extends Item { players: number }
export interface Food extends Item { price: number }
export interface Film extends Item { year: number }

// план на вечер: одна игра и одна еда
export interface Evening { game: Game; food: Food }

export const games: Game[] = [
  { emoji: "🕵️", title: "Мафия", players: 12 },
  { emoji: "🐊", title: "Крокодил", players: 10 },
  { emoji: "🎲", title: "Монополия", players: 6 },
  { emoji: "🎩", title: "Фокусы", players: 20 },
  { emoji: "🎮", title: "Приставка", players: 4 },
  { emoji: "🎤", title: "Караоке", players: 15 },
];

export const food: Food[] = [
  { emoji: "🍕", title: "Пицца", price: 650 },
  { emoji: "🍜", title: "Лагман", price: 280 },
  { emoji: "🍔", title: "Бургер", price: 320 },
  { emoji: "🥟", title: "Манты", price: 260 },
  { emoji: "🍿", title: "Попкорн", price: 120 },
  { emoji: "🍉", title: "Арбуз", price: 200 },
];

// пока не на странице: этот список вы подключите сами
export const films: Film[] = [
  { emoji: "🦁", title: "Мадагаскар", year: 2005 },
  { emoji: "🐀", title: "Рататуй", year: 2007 },
  { emoji: "🏎️", title: "Тачки", year: 2006 },
  { emoji: "🚢", title: "Титаник", year: 1997 },
  { emoji: "🎈", title: "Вверх", year: 2009 },
  { emoji: "🐠", title: "В поисках Немо", year: 2003 },
];
