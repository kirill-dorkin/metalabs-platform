// Готово: команды турнира.
export type Team = { id: number; name: string; city: string; players: number; max: number };

export const startTeams: Team[] = [
  { id: 1, name: "Барсы", city: "Бишкек", players: 4, max: 5 },
  { id: 2, name: "Тулпар", city: "Ош", players: 5, max: 5 },
  { id: 3, name: "Беркуты", city: "Каракол", players: 2, max: 5 },
  { id: 4, name: "Архар", city: "Нарын", players: 3, max: 5 },
  { id: 5, name: "Волки", city: "Талас", players: 5, max: 5 },
  { id: 6, name: "Манас", city: "Токмок", players: 1, max: 5 },
];
