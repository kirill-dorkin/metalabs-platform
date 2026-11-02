# HTML&CSS #15 · GitHub и Pages · Сценарий «Сайт кофейни в интернете» (40 мин)

**До урока:** попросите всех зарегистрироваться на github.com заранее (подтвердить почту!). На уроке — вход в VS Code: Accounts → Sign in with GitHub. Распакуйте joint.zip. Шаги — в TASK.md, решение — `teacher/joint-solution.sh` (GitHub там заменён локальным репозиторием, команды те же).

| Шаг | Что | Новое | Мин |
|---|---|---|---|
| 0 | вход в GitHub в VS Code | авторизация | 7 |
| 1 | init, add, commit | повторение урока 14 | 4 |
| 2 | README.md, коммит | описание проекта | 4 |
| 3 | New repository (пустой!), remote add | remote, origin | 7 |
| 4 | push -u, status -sb | push | 6 |
| 5 | Settings → Pages | публикация | 6 |
| 6 | правка README на сайте → pull | pull | 6 |

## Живые демонстрации
- **3.** Покажите кнопку «Code» на GitHub — оттуда копируем адрес. `git remote -v` — адрес виден.
- **4.** После push обновите страницу репозитория: файлы, README внизу, «2 commits».
- **5.** Пока Pages собирает сайт — вкладка Actions, жёлтый кружок → зелёная галочка. Откройте ссылку с телефона.
- **6.** До pull: `git fetch` и `git status -sb` — `[behind 1]`. После pull — история совпала.
- **Бонус.** Нарушьте правило: правка на GitHub, своя правка локально, push — rejected. Читаем ошибку, делаем pull, потом push.

## Частые ошибки
| Ошибка | Что увидят |
|---|---|
| репозиторий создан с README | push: rejected (fetch first) — проще удалить репозиторий и создать пустой |
| пароль в терминале | Authentication failed — вход через VS Code или токен |
| ветка master, а пишут main | `src refspec main does not match any` — `git branch -M main` |
| `<логин>` скопировали с угловыми скобками | repository not found |
| Pages: выбрали папку /docs | 404 — нужна / (root) |
| index.html в подпапке | на сайте README или 404 |
