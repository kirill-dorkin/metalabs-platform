// Учебный сервер лагеря готов: отвечает с задержкой и хранит записи в localStorage, поэтому они переживают F5.
// Каждый запрос он пишет в журнал, журнал видно на пульте
export type Note = { id: number; author: string; text: string; likes: number; mine: boolean };
type Line = { n: number; request: string; status: "ждём" | "готово" | "отказ" };

const KEY = "son-kul-book";
const DELAY = 400;
const seed: Note[] = [
  { id: 3, author: "Айбек, Бишкек", text: "Считал звёзды. На двести четырнадцатой уснул.", likes: 12, mine: false },
  { id: 2, author: "Чолпон, Ош", text: "Впервые пила кумыс. Лошадь смотрела с интересом.", likes: 31, mine: false },
  { id: 1, author: "Марта, Берлин", text: "Приехала на день. Живу здесь вторую неделю.", likes: 27, mine: false },
];

const load = (): Note[] => JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(seed));
const save = (notes: Note[]) => localStorage.setItem(KEY, JSON.stringify(notes));

export const journal: Line[] = [];
export const savedCount = () => load().length;

function answer<T>(request: string, work: () => T): Promise<T> {
  const line: Line = { n: journal.length, request, status: "ждём" };
  const tell = () => window.dispatchEvent(new Event("server"));
  journal.push(line);
  tell();
  return new Promise((ok, fail) =>
    setTimeout(() => {
      try {
        ok(work());
        line.status = "готово";
      } catch (error) {
        fail(error);
        line.status = "отказ";
      }
      tell();
    }, DELAY)
  );
}

export const getNotes = () => answer("GET /notes", load);
export const getCount = () => answer("GET /count", savedCount);

export const addNote = (text: string) =>
  answer("POST /notes", () => {
    if (!text.trim()) throw new Error("Пустую страницу книга не принимает");
    const notes = load();
    const id = Math.max(0, ...notes.map((n) => n.id)) + 1;
    save([{ id, author: "Вы", text: text.trim(), likes: 0, mine: true }, ...notes]);
  });

// в ответе только номер записи и сколько у неё теперь сердечек
export const sendLike = (id: number) =>
  answer("PATCH /notes/" + id, () => {
    const notes = load().map((n) => (n.id === id ? { ...n, likes: n.likes + 1 } : n));
    save(notes);
    return { id, likes: notes.find((n) => n.id === id)!.likes };
  });

export const eraseNote = (id: number) =>
  answer("DELETE /notes/" + id, () => save(load().filter((n) => n.id !== id)));
