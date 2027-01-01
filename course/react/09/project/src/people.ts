// Жильцы дома: по массиву на каждый этаж, сверху вниз. Имена, значки и дела меняйте на свои,
// только имена не повторяйте: по имени дом узнаёт, кто уснул
export type Person = { name: string; icon: string; busy: string };

export const floors: Person[][] = [
  [
    { name: "Айбек", icon: "🎸", busy: "играет на гитаре" },
    { name: "Нурай", icon: "🎮", busy: "проходит уровень" },
  ],
  [
    { name: "Бабушка", icon: "🧶", busy: "вяжет носки" },
    { name: "Тимур", icon: "💻", busy: "пишет код" },
  ],
  [
    { name: "Айжан", icon: "🎧", busy: "слушает музыку" },
    { name: "Мирлан", icon: "🍕", busy: "доедает пиццу" },
  ],
];

// имена всех жильцов одним массивом: вечером никто ещё не спит
export const everyone = floors.flat().map((person) => person.name);
