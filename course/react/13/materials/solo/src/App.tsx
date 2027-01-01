// ═══════════════════════════════════════════════════════════════
//  React #13 · Самостоятельно · ТЗ: пользователи через thunk
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» и откройте адрес из терминала
//  (обычно http://localhost:5173). Сохранили — страница обновилась сама.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока файл пустой, страница белая, в консоли ошибка про default: так и
//  надо. Начните шаг 1 с export default function App() { return ( … ); }
//  Добавили useState или useEffect и сохранили — состояние начнётся
//  сначала. Это нормально: повторите действия.
//  Сохранили файл среза (…Slice.ts) или store.ts — страница загрузится
//  заново, стор пустой: сначала повторите действия прошлых шагов.
//
//  Готово: store.ts (логгер), hooks.ts, main.tsx, заготовка usersSlice.ts.
//  «Сервер»: public/users.json, public/users/1.json и 2.json (3.json НЕТ).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СПИСОК: THUNK ──────────────────────────────────────
// Что: в usersSlice.ts — fetchUsers = createAsyncThunk("users/fetchAll", …)
//      загружает /users.json (проверка r.ok). extraReducers: pending → "loading",
//      fulfilled → list и "ok", rejected → "error".



// ── ШАГ 2 · ЗАГРУЗИТЬ И ПОКАЗАТЬ ───────────────────────────────
// Что: <main><h1>Пользователи</h1>, useEffect → dispatch(fetchUsers()).
//      <ul className="users">: кнопка с именем на каждого.
// Проверка: → users/fetchAll/pending
//           → users/fetchAll/fulfilled



// ── ШАГ 3 · ПОИСК — НЕ В СТОРЕ ─────────────────────────────────
// Что: <input placeholder="Поиск"> в useState, фильтр по имени.
//      Большие и маленькие буквы не различайте (toLowerCase, JavaScript #8).
//      Новые действия НЕ отправляются — данные уже есть.
// Действие: введите «ай».
// Страница: Айпери, Айбек



// ── ШАГ 4 · THUNK С АРГУМЕНТОМ ─────────────────────────────────
// Что: fetchUser = createAsyncThunk<UserDetails, number, { rejectValue: string }>(
//        "users/fetchOne", async (id, { rejectWithValue }) => {
//          const r = await fetch("/users/" + id + ".json");
//          if (!r.ok) return rejectWithValue("Пользователь " + id + " не найден");
//          return (await r.json()) as UserDetails;
//        });
//      extraReducers: pending → detailsStatus "loading"; fulfilled → current и detailsStatus "ok";
//      rejected → current = null, detailsStatus "error", detailsError = action.payload ?? "Ошибка".



// ── ШАГ 5 · КАРТОЧКА ───────────────────────────────────────────
// Что: клик по имени → dispatch(fetchUser(id)).
//      <div className="details">: ok — «email · город», error — текст ошибки.
// Действие: очистите поиск, кликните «Айпери».
// Проверка: → users/fetchOne/pending
//           → users/fetchOne/fulfilled
// Страница: aiperi@mail.kg · Бишкек



// ── ШАГ 6 · СВОЯ ОШИБКА (rejectWithValue) ──────────────────────
// Действие: кликните «Айбек» (файла нет).
// Проверка: → users/fetchOne/pending
//           → users/fetchOne/rejected
// Страница: Пользователь 3 не найден



// ── ШАГ 7 · НЕ ГРУЗИТЬ ПОВТОРНО (condition) ────────────────────
// Что: третий аргумент createAsyncThunk:
//        { condition: (id, { getState }) =>
//            (getState() as RootState).users.current?.id !== id }
//      Если тот же пользователь уже открыт — thunk не запускается совсем.
//      Тип RootState возьмите из store.ts:
//        import type { RootState } from "./store";
// Действие: кликните «Нурлан» два раза.
// Проверка: → users/fetchOne/pending
//           → users/fetchOne/fulfilled



// ── ШАГ 8 · СКОЛЬКО ЗАГРУЖЕНО ──────────────────────────────────
// Что: <p className="count">Загружено: {list.length}</p> и
//      пока список грузится — <p className="status">Загрузка…</p>.
// Страница: Загружено: 3
