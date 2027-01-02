// Готовый файл: участники клуба, комнаты и тип сообщения.
// Токен в настоящем приложении проверяет JwtService (NestJS #12), здесь вместо него список
const MEMBERS = new Map<unknown, string>([
  ["club-alina", "Алина"],
  ["club-daniyar", "Данияр"],
  ["club-sezim", "Сезим"],
]);

// знакомый токен: имя; чужой токен или его нет: undefined
export const nameByToken = (token: unknown) => MEMBERS.get(token);

export const ROOMS = ["музыка", "кино", "спорт"];

export type Message = { id: number; from: string; text: string };
