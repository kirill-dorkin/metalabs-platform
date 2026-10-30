// ═══ Учебный «сервер» трекера привычек — готовый файл, НЕ трогаем ═══
// Отвечает с задержкой, хранит данные в localStorage, печатает каждый запрос.

export type Habit = { id: number; title: string; target: number; done: number; doneToday: boolean };

const KEY = "server-habits";
const DELAY = 200;
const seed: Habit[] = [
  { id: 1, title: "Вода 2 литра", target: 7, done: 3, doneToday: false },
  { id: 2, title: "Зарядка", target: 5, done: 5, doneToday: true },
  { id: 3, title: "Чтение 20 минут", target: 7, done: 1, doneToday: false },
];

const load = (): Habit[] => JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(seed));
const save = (list: Habit[]) => localStorage.setItem(KEY, JSON.stringify(list));
const wait = <T>(fn: () => T) => new Promise<T>((ok, fail) => setTimeout(() => { try { ok(fn()); } catch (e) { fail(e); } }, DELAY));
const find = (list: Habit[], id: number) => {
  const h = list.find((x) => x.id === id);
  if (!h) throw new Error("Привычка не найдена");
  return h;
};

export function getHabits() {
  console.log("Сервер: GET /habits");
  return wait(() => load());
}

export function addHabit(data: { title: string; target: number }) {
  console.log("Сервер: POST /habits");
  return wait(() => {
    if (data.title.trim().length < 2) throw new Error("Название слишком короткое");
    if (!(data.target >= 1 && data.target <= 7)) throw new Error("Цель — от 1 до 7 раз в неделю");
    const list = load();
    const h: Habit = { id: Math.max(0, ...list.map((x) => x.id)) + 1, title: data.title.trim(), target: data.target, done: 0, doneToday: false };
    save([...list, h]);
    return h;
  });
}

export function checkIn(id: number) {
  console.log("Сервер: PATCH /habits/" + id + "/check");
  return wait(() => {
    const list = load();
    const h = find(list, id);
    if (h.doneToday) throw new Error("Уже отмечено сегодня");
    const updated = { ...h, done: h.done + 1, doneToday: true };
    save(list.map((x) => (x.id === id ? updated : x)));
    return updated;
  });
}

export function updateHabit(patch: { id: number; title?: string; target?: number }) {
  console.log("Сервер: PATCH /habits/" + patch.id);
  return wait(() => {
    const list = load();
    const updated = { ...find(list, patch.id), ...patch };
    save(list.map((x) => (x.id === patch.id ? updated : x)));
    return updated;
  });
}

export function deleteHabit(id: number) {
  console.log("Сервер: DELETE /habits/" + id);
  return wait(() => {
    save(load().filter((x) => x.id !== id));
    return id;
  });
}

export function resetWeek() {
  console.log("Сервер: POST /habits/reset");
  return wait(() => {
    const list = load().map((x) => ({ ...x, done: 0, doneToday: false }));
    save(list);
    return list;
  });
}
