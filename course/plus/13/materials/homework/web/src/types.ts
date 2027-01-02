export type Message = { id: number; from: string; text: string };

// что сервер отвечает через return
export type Answer = { ok: boolean; error?: string; history?: Message[] };

// участники для экрана входа. Токен тут вместо настоящего входа по паролю
export const MEMBERS = [
  { name: "Алина", token: "club-alina" },
  { name: "Данияр", token: "club-daniyar" },
  { name: "Сезим", token: "club-sezim" },
];

export const ROOMS = ["музыка", "кино", "спорт"];
