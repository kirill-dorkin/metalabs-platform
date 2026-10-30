# HTML/CSS #14 · Git локально · Сценарий «История сайта кофейни» (35 мин)

**До урока:** у всех должен быть установлен Git (`git --version` в терминале). На Windows — Git for Windows, в VS Code терминал Git Bash или PowerShell. Распакуйте joint.zip, откройте папку в VS Code, терминал — Terminal → New Terminal.
Шаги — в TASK.md, решение — `teacher/joint-solution.sh` (те же команды подряд).

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 0 | git config user.name / user.email / init.defaultBranch | настройка | 5 |
| 1 | init, status --short | репозиторий | 5 |
| 2 | .gitignore с notes.txt | исключения | 4 |
| 3 | add ., commit, log | первый коммит | 6 |
| 4 | правка, status, diff --name-only | изменения | 5 |
| 5 | второй коммит, log | история | 4 |
| 6 | испортить и restore | откат | 6 |

## Живые демонстрации
- **0.** `git config --global --list` — что настроено. Без user.name первый коммит выдаст ошибку «Please tell me who you are».
- **1.** Покажите скрытую папку .git (в Finder: Cmd+Shift+. / в Проводнике: Вид → Скрытые). «Здесь вся история. Удалите .git — истории нет, файлы на месте».
- **3.** Сначала commit без add — «nothing added to commit». Потом add и commit.
- **4.** Полный `git diff` — красная и зелёная строка. Выход — q.
- **5.** Полный `git log` — автор и дата у каждого коммита. Выход — q.
- **Бонус.** VS Code → вкладка Source Control: те же три зоны мышкой. Но сначала — терминал, чтобы понимать, что происходит.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| терминал не в папке joint | «not a git repository» или git init в домашней папке |
| commit без -m | открылся vim — Esc, `:q!`, Enter |
| .gitignore назвали gitignore.txt | notes.txt всё ещё в статусе |
| `git add.` без пробела | «git: 'add.' is not a git command» |
| забыли сохранить style.css | статус пустой на шаге 4 |
| ветка называется master | на шаге 0 пропустили init.defaultBranch — не страшно, разберём на уроке 16 |
