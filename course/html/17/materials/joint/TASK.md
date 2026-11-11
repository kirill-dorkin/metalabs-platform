═══════════════════════════════════════════════════════
HTML&CSS #17 · Практика вместе · Старт проекта в паре
═══════════════════════════════════════════════════════
Работаем ВДВОЁМ на двух компьютерах. Капитан —
у кого этот архив; напарник получит проект через GitHub.
Каркас сайта готов: index.html, contacts.html, style.css.
Студент А делает главную, Студент Б — контакты.
Каждый правит СВОЙ файл — так конфликтов не будет.
Вместо <логин> — логин капитана на GitHub.

── ШАГ 1 · КАПИТАН: РЕПОЗИТОРИЙ ──
Что: init, add ., commit «Каркас проекта». Пустой
     репозиторий master-site на GitHub, remote add
     origin, push -u origin main. Состояние ветки.
     Затем на GitHub: Settings → Collaborators →
     Add people → логин напарника.
Проверьте: git status -sb печатает ## main...origin/main,
           на GitHub видны файлы, напарник получил
           приглашение.

── ШАГ 2 · НАПАРНИК: КЛОН ──
Что: примите приглашение (письмо или github.com/
     notifications). Склонируйте:
     git clone https://github.com/<логин>/master-site.git
     cd master-site, история сообщений.
Проверьте: у напарника в master-site git log --format=%s
           печатает:
           Каркас проекта

── ШАГ 3 · КАЖДЫЙ — В СВОЕЙ ВЕТКЕ ──
Что: Студент А: ветка feature/home, в index.html
     внутри main — <h1>Наши услуги</h1>.
     Студент Б: ветка feature/contacts, в contacts.html
     внутри main — <h1>Как нас найти</h1>.
     Каждый: add, commit, push -u origin <своя ветка>.
     Когда оба отправили: git fetch, ветки на GitHub.
Проверьте: git branch -r показывает 3 ветки:
           origin/feature/contacts
           origin/feature/home
           origin/main

── ШАГ 4 · PULL REQUEST И РЕВЬЮ ──
Что: каждый открывает PR своей ветки. Ревьюит ДРУГОЙ:
     Files changed → комментарий к строке → Approve →
     Merge pull request.
Итог: в main оба раздела, у каждого PR есть ревью.

── ШАГ 5 · ОБА: СВЕЖИЙ MAIN ──
Что: switch main, git pull. В каком файле какой раздел:
     grep -l "Наши услуги" *.html
     grep -l "Как нас найти" *.html
Проверьте: первый grep печатает index.html, второй —
           contacts.html: оба раздела попали в main.

── ШАГ 6 · УБОРКА ──
Что: каждый удаляет свою ветку у себя (branch -d)
     и на GitHub (push origin --delete <ветка>).
     git fetch --prune, ветки на GitHub.
Проверьте: git branch -r показывает одну ветку:
           origin/main

── ШАГ 7 · КАПИТАН: САЙТ ──
Что: Settings → Pages → main, / (root) → Save.
     Откройте обе страницы по ссылке и с телефона.
Итог: https://<логин>.github.io/master-site/ —
      ссылка для защиты проекта.
