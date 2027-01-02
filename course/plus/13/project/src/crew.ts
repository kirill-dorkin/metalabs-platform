// Готовый файл: пропуска экипажа. Токен знает только его хозяин, имя по токену находит сервер.
// В настоящем приложении вместо этого списка JWT (NestJS #12)
export const CREW = new Map([
  ["A-101", "Айдай"],
  ["T-202", "Тимур"],
  ["N-303", "Нурлан"],
]);

export const CAPTAIN = "Айдай";

export const ROOMS = ["мостик", "двигатели"];

export type Message = { from: string; text: string };
