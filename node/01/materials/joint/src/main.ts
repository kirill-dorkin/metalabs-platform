// ═══════════════════════════════════════════════════════════════
//  Node.js #1 · Практика вместе · ТЗ: список дел в файле
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm start» — вывод появится в терминале.
//  Проверка типов: «npm run check» — должно быть 0 ошибок.
//  Красное подчёркивание в редакторе — наведите мышь и прочтите.
//
//  Браузера нет: программа работает в Node.js и читает файл todos.json
//  рядом с package.json. Хотите начать заново — верните todos.json из архива.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ГДЕ МЫ? ────────────────────────────────────────────
// Что: console.log(typeof window, typeof process);
// Проверка: undefined object
// Подсказка: в Node нет окна и страницы, зато есть process — сама программа.



// ── ШАГ 2 · МОДУЛЬ path ────────────────────────────────────────
// Что: import path from "node:path";
//      const file = "data/todos.json";
//      console.log(path.basename(file), path.extname(file));
// Проверка: todos.json .json



// ── ШАГ 3 · ПРОЧИТАТЬ ФАЙЛ ─────────────────────────────────────
// Что: import { readFile, writeFile } from "node:fs/promises";
//      type Todo = { id: number; text: string; done: boolean };
//      async function readTodos(): Promise<Todo[]> {
//        const text = await readFile("todos.json", "utf8");   // строка
//        return JSON.parse(text);                              // массив
//      }
//      const todos = await readTodos();
//      console.log("Задач в файле: " + todos.length);
// Проверка: Задач в файле: 2



// ── ШАГ 4 · ФАЙЛА НЕТ — НЕ ПАДАЕМ ──────────────────────────────
// Что: в readTodos — try/catch: если ошибка с кодом "ENOENT"
//      ((e as NodeJS.ErrnoException).code) — вернуть [], иначе throw e.
//      Проверьте: readFile("nope.json") в отдельной функции readSafe(file).
//      console.log("Нет файла → " + (await readSafe("nope.json")).length);
// Проверка: Нет файла → 0



// ── ШАГ 5 · ЗАПИСАТЬ ФАЙЛ ──────────────────────────────────────
// Что: async function saveTodos(list: Todo[]) {
//        await writeFile("todos.json", JSON.stringify(list, null, 2));
//      }



// ── ШАГ 6 · КОМАНДЫ ────────────────────────────────────────────
// Что: async function run(args: string[]) — по первому слову:
//        "list"   → каждая задача: (✓ или ·) + " " + id + ". " + text
//        "add"    → новая задача из остальных слов (args.slice(1).join(" ")),
//                    id = max + 1, сохранить, console.log("Добавлено: " + text)
//        "done"   → отметить по id, сохранить, console.log("Готово: " + text)
//        иначе    → console.log("Неизвестная команда: " + args[0])



// ── ШАГ 7 · АРГУМЕНТЫ КОМАНДНОЙ СТРОКИ ─────────────────────────
// Что: const args = process.argv.slice(2);  — всё после «tsx src/main.ts»
//      Если args есть — await run(args). Иначе — сценарий шага 8.
// Подсказка: в терминале: npm start -- add Позвонить маме
//            (всё после «--» npm передаст программе)



// ── ШАГ 8 · СЦЕНАРИЙ БЕЗ АРГУМЕНТОВ ────────────────────────────
// Что: await run(["add", "Позвонить", "маме"]); await run(["done", "1"]);
//      await run(["list"]); await run(["fly"]);
// Проверка: Добавлено: Позвонить маме
//           Готово: Купить хлеб
//           ✓ 1. Купить хлеб
//           ✓ 2. Сделать ДЗ
//           · 3. Позвонить маме
//           Неизвестная команда: fly
// Подсказка: откройте todos.json — задачи действительно записались на диск.
