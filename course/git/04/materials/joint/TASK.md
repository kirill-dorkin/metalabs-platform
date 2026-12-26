═══════════════════════════════════════════════════════
Git #4 · Практика вместе · Старт проекта в паре
═══════════════════════════════════════════════════════
Работаем ВДВОЁМ на двух компьютерах. Капитан —
у кого этот архив; напарник получит проект через GitHub.
Каркас сайта готов: index.html, services.html, style.css.
Как Аида и Тимур в уроке: капитан делает главную
(index.html), напарник — услуги (services.html).
Каждый правит СВОЙ файл — так конфликтов не будет.
Вместо <логин> — логин капитана на GitHub.

Windows: терминал нужен Git Bash (стрелка рядом с «+» в окне
терминала → Git Bash): в PowerShell часть команд работает иначе.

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
Что: Капитан: ветка feature/home, в index.html
     внутри main — <h1>Ремонт за один день</h1>.
     Напарник: ветка feature/services, в services.html
     внутри main — <h1>Наши услуги</h1>.
     Каждый: add, commit (капитан «Главная», напарник
     «Услуги»), push -u origin <своя ветка>.
     Когда оба отправили: git fetch, ветки на GitHub.
Проверьте: git branch -r показывает 3 ветки:
           origin/feature/home
           origin/feature/services
           origin/main
           (бывает ещё origin/HEAD -> origin/main: это указатель
           на главную ветку, не ветка)

── ШАГ 4 · PULL REQUEST И РЕВЬЮ ──
Что: каждый открывает PR своей ветки. Ревьюит ДРУГОЙ:
     Files changed → комментарий к строке → Approve →
     Merge pull request.
Итог: в main оба раздела, у каждого PR есть ревью.

── ШАГ 5 · ОБА: СВЕЖИЙ MAIN ──
Что: switch main, git pull. В каком файле какой раздел:
     grep -l "Ремонт за один день" *.html
     grep -l "Наши услуги" *.html
Проверьте: первый grep печатает index.html, второй —
           services.html: обе страницы попали в main.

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
