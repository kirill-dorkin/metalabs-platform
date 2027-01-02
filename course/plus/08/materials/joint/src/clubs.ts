// Готово: кружки.
export type Club = { name: string; days: string; time: string; room: string };

export const clubs: Club[] = [
  { name: "Робототехника", days: "Пн, Ср", time: "16:00", room: "Кабинет 12" },
  { name: "Шахматы", days: "Вт, Чт", time: "15:00", room: "Библиотека" },
  { name: "Баскетбол", days: "Пн, Пт", time: "17:30", room: "Спортзал" },
  { name: "Театр", days: "Ср, Сб", time: "14:00", room: "Актовый зал" },
  { name: "Дизайн", days: "Вт, Пт", time: "16:30", room: "Кабинет 7" },
  { name: "Гитара", days: "Чт, Сб", time: "13:00", room: "Кабинет 3" },
];
