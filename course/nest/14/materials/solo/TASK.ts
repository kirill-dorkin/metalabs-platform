// ═══════════════════════════════════════════════════════════════
//  NestJS #14 · Дополнительно · ТЗ: книжная полка
//
//  api/ ГОТОВ полностью (префикс /api, CORS, книги с поиском): cd api → npm install → npm run db:reset → npm start
//  web/ пишете вы: cd web → npm install → npm run dev → http://localhost:5173. Консоль браузера: F12.
//  Адреса API: GET /api/books (и ?q=текст), POST /api/books { title, author, rating }, DELETE /api/books/:id.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КЛИЕНТ И СПИСОК ────────────────────────────────────
// Что: web/src/api.ts: request<T>(method, path, body?) как в практике урока;
//        в лог идёт decodeURIComponent(path), чтобы кириллица читалась: "API: GET /books?q=Айтматов → 200".
//      App: useQuery({ queryKey: ["books", q], queryFn: () => api.books(q) }) (q пока "");
//        <ul className="books">: <li> «название, автор · ★★★★★» и кнопка «Убрать»; <p className="count">Книг: N</p>.
// Проверка: API: GET /books → 200
// Страница: Белый пароход, Джамиля, Мастер и Маргарита · Книг: 3



// ── ШАГ 2 · ДОБАВИТЬ КНИГУ ─────────────────────────────────────
// Что: форма: input name="title", input name="author", select name="rating" (5…1), кнопка «Добавить».
//      useMutation(api.addBook) → onSuccess: очистить поля, invalidateQueries({ queryKey: ["books"] }).
//      Ошибка с сервера → <p className="error">.
// Действие: «Плаха», автор «А» → «Добавить». Исправьте автора на «Чингиз Айтматов» → «Добавить».
// Проверка: API: POST /books → 400
//           API: POST /books → 201
//           API: GET /books → 200
// Страница: author: от 2 до 60 символов, потом Книг: 4
// Подсказка: rating из select это строка! Number(e.target.value), иначе сервер ответит 400.



// ── ШАГ 3 · ПОИСК ──────────────────────────────────────────────
// Что: форма поиска: input className="search" и кнопка «Найти» → setQ(search.trim()).
//      api.books(q): q есть → "/books?q=" + encodeURIComponent(q).
// Действие: «Айтматов» → «Найти».
// Проверка: API: GET /books?q=Айтматов → 200
// Страница: Белый пароход, Джамиля, Плаха
// Подсказка: q стоит в queryKey: у каждого поиска свой кэш. Вернитесь к пустому поиску: список покажется сразу.



// ── ШАГ 4 · УБРАТЬ ─────────────────────────────────────────────
// Что: «Убрать» → useMutation(api.removeBook) → invalidateQueries({ queryKey: ["books"] }).
// Действие: уберите «Плаху» (поиск «Айтматов» остаётся).
// Проверка: API: DELETE /books/4 → 204
//           API: GET /books?q=Айтматов → 200
// Страница: Книг: 2
// Подсказка: invalidateQueries({ queryKey: ["books"] }) сбрасывает ВСЕ ключи, начинающиеся с "books": и поиск, и полный список.
