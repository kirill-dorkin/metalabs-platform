// «Сервер» приставки: настоящие запросы к файлам из папки public. Каждый ответ нарочно ждёт 0,8 секунды, чтобы загрузку было видно
export type Paint = Record<string, string>;
export type Cover = { id: string; title: string; color: string; paint: Paint; icon: string[] };
export type GameFile = {
  id: string;
  title: string;
  hint: string;
  speed: number;
  sky: [string, string];
  sun: string;
  hills: string;
  ground: string;
  paint: Paint;
  hero: [string[], string[]];
  block: string[];
  blockPaint: Paint;
};
export type GameData = GameFile & { players: number };

async function load<T>(url: string): Promise<T> {
  await new Promise((done) => setTimeout(done, 800));
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

export function fetchGames() {
  return load<Cover[]>("/games.json");
}

// Сколько человек играет, настоящий сервер считал бы сам. Здесь при каждом запросе игроков становится больше
const online: Record<string, number> = { horse: 214, bars: 168, fish: 97, moon: 41 };
let dusty = true;

export async function fetchGame(id: string): Promise<GameData> {
  const game = await load<GameFile>("/games/" + id + ".json");
  if (id === "moon" && dusty) {
    dusty = false; // «Луноход» не открывается с первого раза
    throw new Error("Картридж запылился");
  }
  online[id] += 3 + Math.floor(Math.random() * 9);
  return { ...game, players: online[id] };
}
