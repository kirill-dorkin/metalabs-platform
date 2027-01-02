// Готовый файл: кто к нам ходит. Токен человек получил при входе на сайт.
// В настоящем приложении токен проверяет JwtService (NestJS #12), здесь вместо него список
export type User = { id: number; name: string; role: "client" | "operator" };

const PEOPLE = new Map<unknown, User>([
  ["tok-aizada", { id: 1, name: "Айзада", role: "client" }],
  ["tok-marat", { id: 2, name: "Марат", role: "client" }],
  ["tok-nurai", { id: 7, name: "Нурай", role: "operator" }],
]);

// знакомый токен: человек; чужой токен или его нет: undefined
export const userByToken = (token: unknown) => PEOPLE.get(token);

// clientId: чей это разговор. from: имя автора
export type Message = { clientId: number; from: string; text: string };
