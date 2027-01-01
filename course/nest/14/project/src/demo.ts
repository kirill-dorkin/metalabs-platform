// Учебный сервер для страницы курса: NestJS в браузере не запустить. Отвечает так же, как api/src.
// В скачанном проекте не работает: там страница спрашивает настоящий сервер
const SHIPS: Record<string, string[][]> = {
  "issyk-kul": [["Б2", "В2", "Г2"], ["Е4", "Е5"], ["А5"], ["Г6"]],
  "son-kul": [["Д2", "Д3", "Д4"], ["А2", "А3"], ["В5"], ["Е6"]],
};
const shots: Record<string, string[]> = { "issyk-kul": ["А5", "Д2", "В4"], "son-kul": ["Г4", "А2", "В5"] };

const reply = (status: number, data?: unknown) => new Response(data ? JSON.stringify(data) : null, { status });
const refuse = (statusCode: number, message: string | string[]) => reply(statusCode, { statusCode, message });

function map(lake: string) {
  const fired = shots[lake], cells: Record<string, string> = {};
  for (const cell of fired) {
    const ship = SHIPS[lake].find((s) => s.includes(cell));
    cells[cell] = !ship ? "miss" : ship.every((c) => fired.includes(c)) ? "sunk" : "hit";
  }
  const left = SHIPS[lake].filter((s) => !s.every((c) => fired.includes(c))).length;
  return { shots: fired.length, left, cells };
}

export async function demo(path: string, init: RequestInit): Promise<Response> {
  const lake = path.split("/")[2];
  if (init.method === "GET") return SHIPS[lake] ? reply(200, map(lake)) : refuse(404, "Нет озера " + lake);
  if (init.method === "DELETE") {
    shots[lake] = [];
    return reply(204);
  }
  const shot = JSON.parse(String(init.body ?? "{}"));
  if (!shot.cell) return refuse(400, ["lake: такого озера нет", "cell: от А1 до Е6"]);
  if (shots[shot.lake].includes(shot.cell)) return refuse(409, "Сюда уже стреляли: " + shot.cell);
  shots[shot.lake].push(shot.cell);
  return reply(201, shot);
}
