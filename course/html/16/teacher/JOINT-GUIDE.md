# HTML/CSS #16 · Git в команде · Сценарий «Ветки и конфликт» (35 мин)

**До урока:** распакуйте joint.zip. Шаги — в TASK.md, решение — `teacher/joint-solution.sh`. Каждый проходит обе роли сам (меню и заголовок) — на уроке 17 то же самое будут делать в парах.
Совет: после каждой команды `git branch` — где мы.

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 1 | основа, git branch | main | 3 |
| 2 | switch -c feature/menu, коммит | ветка | 6 |
| 3 | switch main — меню пропало | изоляция | 3 |
| 4 | merge feature/menu | fast-forward | 4 |
| 5 | две ветки правят h1, merge — конфликт | конфликт | 8 |
| 6 | убрать маркеры, add, commit | решение | 7 |
| 7 | branch -d | уборка | 2 |

## Живые демонстрации
- **2–3.** Переключайтесь между ветками и смотрите на index.html в VS Code: меню появляется и исчезает. «Ветка — альтернативная версия файлов».
- **4.** `git log --oneline --graph --all` до и после merge — прямая линия, указатель main перепрыгнул.
- **5.** Откройте index.html в VS Code: подсветка конфликта и кнопки Accept Current / Incoming / Both. Решите руками, кнопки покажите как подсказку.
- **6.** `git log --oneline --graph` — видно «ромбик»: две ветки сошлись.
- **PR.** Если есть время — покажите PR на своём GitHub: Files changed, комментарий к строке, Approve, Merge.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| merge из ветки feature (не из main) | main не изменился, в ветке — лишнее |
| удалили только `<<<<<<<` | на странице `=======` и второй h1 |
| commit без add после конфликта | «Committing is not possible because you have unmerged files» |
| switch с несохранёнными правками | «Your local changes would be overwritten» — сначала commit |
| ветка master вместо main | шаг 1 «* master» — переименовать: `git branch -M main` |
