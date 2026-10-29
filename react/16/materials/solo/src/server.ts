// ═══ Учебный «сервер» заметок — готовый файл, НЕ трогаем ═══
// Отвечает с задержкой, хранит данные в localStorage, печатает запросы.

export type Note = { id: number; text: string; pinned: boolean };

const KEY = "server-notes";
const DELAY = 200;
const seed: Note[] = [{ id: 1, text: "Купить подарок", pinned: false }];

const load = (): Note[] => JSON.parse(localStorage.getItem(KEY) ?? JSON.stringify(seed));
const save = (notes: Note[]) => localStorage.setItem(KEY, JSON.stringify(notes));
const wait = <T>(fn: () => T) => new Promise<T>((ok, fail) => setTimeout(() => { try { ok(fn()); } catch (e) { fail(e); } }, DELAY));

export function getNotes() {
  console.log("Сервер: GET /notes");
  return wait(() => load());
}

export function addNote(text: string) {
  console.log("Сервер: POST /notes");
  return wait(() => {
    if (text.length > 30) throw new Error("Слишком длинно: максимум 30");
    const notes = load();
    const note = { id: Math.max(0, ...notes.map((n) => n.id)) + 1, text, pinned: false };
    save([...notes, note]);
    return note;
  });
}

export function updateNote(note: { id: number; text?: string; pinned?: boolean }) {
  console.log("Сервер: PATCH /notes/" + note.id);
  return wait(() => {
    const notes = load().map((n) => (n.id === note.id ? { ...n, ...note } : n));
    save(notes);
    return notes.find((n) => n.id === note.id)!;
  });
}

export function deleteNote(id: number) {
  console.log("Сервер: DELETE /notes/" + id);
  return wait(() => {
    save(load().filter((n) => n.id !== id));
    return id;
  });
}
