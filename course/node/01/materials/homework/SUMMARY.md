# Node.js #1. Node.js и TypeScript на сервере — шпаргалка

## Запуск (runtime)
- `npm start` запускает `tsx src/main.ts`.
- Вывод в терминале.
- Нет document и window, есть process.

## Модули (node:)
- `import { readFile } from "node:fs/promises"`.
- `import path from "node:path"`.
- `path.join("data", "todos.json")`.

## Читать (read)
- `await readFile(f, "utf8")`: строка.
- `JSON.parse`: данные.
- ENOENT: вернуть запасное значение.

## Писать (write)
- `push` меняет только память.
- `JSON.stringify(x, null, 2)`: текст.
- `await writeFile(f, text)`: на диск.

## Терминал (CLI)
- `npm start -- add Хлеб`.
- `process.argv.slice(2)`: слова.
- `process.exitCode = 1` при ошибке.

## Память и диск (state)
- Переменные живут до конца программы.
- Файл остаётся после перезапуска.
- Изменили данные: запишите файл.

## Исключения и ловушки
1. readFile без await: Promise, а не текст.
2. readFile без "utf8": Buffer, сырые байты.
3. Изменили массив: файл сам не изменится, нужен writeFile.
4. Путь считается от папки запуска, её даёт process.cwd().
5. Нет файла: ошибка ENOENT. Поймайте её и верните запасное значение.
6. Пишите npm start -- команда: после «--» npm ничего не забирает себе.
7. process.argv: первые два элемента это путь к node и к файлу.
8. document и window в Node.js не существуют.
9. path.join на Windows ставит «\»: не склеивайте пути руками.
10. Код выхода 0 значит успех, другое число ошибку.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Среда выполнения | runtime | «рантайм» | `Node.js` |
| Запуск TypeScript | tsx | «ти-эс-икс» | `npm start` |
| Встроенный модуль | built-in module | «билт-ин» | `node:fs` |
| Файловая система | file system | «файл систем» | `readFile, writeFile` |
| Путь | path | «пас» | `node:path` |
| Кодировка | encoding | «энкодинг» | `"utf8"` |
| Процесс | process | «процесс» | `process.argv` |
| Аргументы | arguments | «аргументы» | `npm start -- add` |
| Код выхода | exit code | «эксит код» | `process.exitCode` |
| Интерфейс командной строки | CLI | «си-эл-ай» | `команды в терминале` |
| Нет файла | ENOENT | «и-ноу-энт» | `no such file` |
| Сохранить надолго | persist | «персист» | `writeFile` |
| Сырые байты | Buffer | «буфер» | `без "utf8"` |
| Типы Node.js | @types/node | «тайпс нод» | `devDependencies` |
