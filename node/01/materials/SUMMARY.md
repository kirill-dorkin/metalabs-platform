# Node.js #1. Node.js и TypeScript на сервере — шпаргалка

## Node.js (runtime)
- JS/TS вне браузера.
- Нет document и window.
- Есть fs, path, process.

## Модули (node:)
- `import { readFile } from "node:fs/promises"`.
- `import path from "node:path"`.
- Типы — @types/node.

## Читать (read)
- `await readFile(f, "utf8")` → строка.
- `JSON.parse` → объект.
- ENOENT → запасное значение.

## Писать (write)
- `JSON.stringify(x, null, 2)`.
- `await writeFile(f, text)`.
- `copyFile` — резервная копия.

## Терминал (CLI)
- `process.argv.slice(2)` — аргументы.
- `npm start -- команда`.
- `process.exitCode = 1` при ошибке.

## Память (state)
- Переменные — до конца программы.
- Файл — навсегда.
- Изменили — сохраните.

## Исключения и ловушки
1. readFile без await — Promise, а не текст.
2. readFile без "utf8" — Buffer.
3. Изменили массив — файл сам не изменится.
4. Путь считается от папки запуска (process.cwd()).
5. Нет файла — ошибка ENOENT; ловите и возвращайте запасное значение.
6. npm start без «--» не передаст аргументы.
7. process.argv: первые два элемента — не ваши аргументы.
8. document и window в Node не существуют.
9. path.join на Windows ставит «\» — не склеивайте пути руками.
10. Код выхода 0 — успех, остальные — ошибка.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Среда выполнения | runtime | «рантайм» | `Node.js` |
| Встроенный модуль | built-in module | «билт-ин» | `node:fs` |
| Файловая система | file system | «эф-эс» | `readFile, writeFile` |
| Путь | path | «пас» | `node:path` |
| Кодировка | encoding | «энкодинг» | `"utf8"` |
| Процесс | process | «процесс» | `process.argv` |
| Аргументы | arguments | «аргументы» | `npm start -- add` |
| Код выхода | exit code | «эксит код» | `process.exitCode` |
| Интерфейс командной строки | CLI | «си-эл-ай» | `команды в терминале` |
| Ввод-вывод | I/O | «ай-оу» | `диск, сеть` |
| Нет файла | ENOENT | «и-ноу-энт» | `no such file` |
| Сохранить надолго | persist | «персист» | `writeFile` |
| Сырые байты | Buffer | «буфер» | `без "utf8"` |
| Типы Node | @types/node | «тайпс нод» | `devDependencies` |
