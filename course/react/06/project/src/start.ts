// Команды, которые уже записались, и рисунки игр. Этот файл готов
export type Team = { name: string; game: string; size: number; live: boolean };

export const start: Team[] = [
  { name: "Барсы", game: "Футбол", size: 5, live: true },
  { name: "Турбо", game: "Гонки", size: 2, live: false },
  { name: "Ход конём", game: "Шахматы", size: 3, live: false },
];

const icons: Record<string, string> = { "Футбол": "⚽", "Гонки": "🏎️", "Шахматы": "♟️", "Танцы": "💃" };
export const iconOf = (game: string) => icons[game] || "🎮";
