/* Git #3. Работа в команде
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (свой черновик и общий документ), у каждой темы вопрос до объяснения и действие после.
   Свой вид «граф веток» оставлен в первой теме. Задания практики и домашнее задание прежние. */
(() => {
  const N = { A: [120, 200, 'Сайт кофейни'], B: [280, 90, 'Раздел меню'], C: [450, 90, 'Время в заголовке'], D: [450, 200, 'Кофе в заголовке'], M: [600, 200, 'Объединили'] };
  const E = { AB: ['A', 'B'], BC: ['B', 'C'], BD: ['B', 'D'], CM: ['C', 'M'], DM: ['D', 'M'] };
  const CONFLICT = '<h1>\n<<<<<<< HEAD\n  Кофейня Утро ☕\n=======\n  Кофейня Утро — с 8:00\n>>>>>>> feature/title\n</h1>';
  const STEPS = [
    { nodes: ['A'], edges: [], refs: { main: 'A' }, head: 'main', cmd: ['git branch'], out: ['* main'], say: 'Один коммит, одна ветка `main`. Ветка — это просто указатель на последний коммит.', term: 'branch — ветка' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'A', 'feature/menu': 'B' }, head: 'feature/menu', cmd: ['git switch -c feature/menu', '# правим index.html, commit', 'git branch'], out: ['* feature/menu', '  main'], say: '`git switch -c` — создать ветку и перейти в неё. Новый коммит двигает только её. main на месте.', term: 'switch — переключиться' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'A', 'feature/menu': 'B' }, head: 'main', cmd: ['git switch main', 'git log --format=%s'], out: ['Сайт кофейни'], say: 'Вернулись в main — в файлах нет меню. Работа в ветке никому не мешает, пока её не влили.', term: 'HEAD — где вы сейчас' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'B', 'feature/menu': 'B' }, head: 'main', cmd: ['git merge feature/menu', 'git log --format=%s'], out: ['Раздел меню', 'Сайт кофейни'], say: '`git merge` — влить ветку. В main ничего нового не было — указатель просто перепрыгнул вперёд.', term: 'merge — слияние' },
    { nodes: ['A', 'B', 'C', 'D'], edges: ['AB', 'BC', 'BD'], refs: { main: 'D', 'feature/title': 'C' }, head: 'main', cmd: ['# в feature/title: h1 «— с 8:00»', '# в main: h1 «☕»'], out: [], say: 'Две ветки разошлись: каждая поменяла ОДНУ И ТУ ЖЕ строку h1 по-своему.', term: 'diverged — разошлись' },
    { nodes: ['A', 'B', 'C', 'D'], edges: ['AB', 'BC', 'BD'], refs: { main: 'D', 'feature/title': 'C' }, head: 'main', conflict: true, cmd: ['git merge feature/title', 'git status --short'], out: ['CONFLICT (content): index.html', 'UU index.html'], say: 'Git не знает, какой вариант правильный, — остановился и вписал оба в файл с маркерами. Решает человек.', term: 'merge conflict — конфликт слияния' },
    { nodes: ['A', 'B', 'C', 'D', 'M'], edges: ['AB', 'BC', 'BD', 'CM', 'DM'], refs: { main: 'M', 'feature/title': 'C' }, head: 'main', cmd: ['# оставили одну строку, маркеры удалили', 'git add .', 'git commit -m "Объединили заголовки"'], out: [], file: '<h1>Кофейня Утро ☕ с 8:00</h1>', say: 'Выбрали итоговый текст, удалили маркеры, add и commit. Коммит слияния соединил две ветки.', term: 'merge commit — коммит слияния' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Терминал: <b>Terminal → New Terminal</b> (Ctrl+`)', 'Команда → <b>Enter</b> → сверить вывод по «Проверьте:» в TASK.md'];

  window.LESSON = {
    track: 'git', n: 3, title: 'Работа в команде', standard: 2,
    materials: {
      joint: { title: 'Практика: ветки и конфликт', files: ['TASK.md', 'index.html'] },
      solo: { title: 'Дополнительно: ветка для подвала', files: ['TASK.md', 'index.html'] },
      homework: { title: 'Домашнее задание: ветка и Pull Request', files: ['TASK.md', 'index.html'] },
    },
    platform: {
      homework: `«Ветка и Pull Request»

Сайт барбершопа. Как в настоящей команде: новую страницу «Контакты» делаем в отдельной ветке, отправляем ветку на GitHub, открываем Pull Request, сливаем его в main и забираем результат к себе. Ветку после слияния удаляем.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code, терминал — Terminal → New Terminal.
2. Нужен вход в GitHub (урок Git #2).
3. Шаги — в TASK.md. Вместо <логин> — ваш логин GitHub.
4. После каждой команды сверяйте вывод по «Проверьте:».

Что нужно сделать (5 шагов):
• основа сайта на GitHub;
• ветка feature/contacts со страницей и push ветки;
• Pull Request и слияние на GitHub;
• pull слитого main;
• удалить ветку у себя и на GitHub.

В конце TASK.md письменно ответьте на 3 вопроса. В ответе на платформе пришлите ссылку на Pull Request.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Создать ветку для своей задачи', 'branch', '`git switch -c feature/menu`: работа идёт отдельно, main цел'],
        ['Влить ветку в main', 'merge', 'Стоим в main и пишем `git merge feature/menu`'],
        ['Решить конфликт слияния', 'conflict', 'Оставить нужное, убрать три маркера, `git add` и `git commit`'],
        ['Влить работу через Pull Request с ревью', 'team', 'push ветки, PR на GitHub, ревью напарника, Merge, `git pull`'],
      ],
    },
    end: {
      next: 'Git #4: проект в паре, каждый в своей ветке, PR, ревью и публикация на GitHub Pages.',
    },

    // «Без кода» (шаблон движка scene): каждый пишет на своём листе, готовое переносят в общий; ветки так же
    scene: { main: { steps: [{ art: 'docs', copy: true, edit: true, label: 'Свой черновик', say: 'Каждый пишет свою часть на своём листе. Общий документ пока не трогают, он остаётся рабочим.' }, { art: 'docs', edit: true, label: 'Перенесли в общий', say: 'Готовую часть переносят в общий документ. Если оба правили одну строку, решают вместе, какую оставить.' }, { art: 'editor', label: 'Git', ok: true, lines: ['git switch -c feature/menu', 'git merge feature/menu'], bad: [2, 4, 9], tip: 'влить в main', say: 'В Git черновик это ветка: работа идёт отдельно от main, а готовое вливают через merge.' }], sum: 'Ветка это свой черновик, готовое вливают в main.', term: 'branch — ветка' } },

    views: {
      // SVG-граф коммитов с указателями веток; справа внизу — терминал или файл
      branches(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const line = (k) => { const [a, b] = E[k], [x1, y1] = N[a], [x2, y2] = N[b]; return y1 === y2 ? 'M' + x1 + ' ' + y1 + ' H' + x2 : 'M' + x1 + ' ' + y1 + ' C' + (x1 + 70) + ' ' + y1 + ' ' + (x2 - 70) + ' ' + y2 + ' ' + x2 + ' ' + y2; };
        const edges = t.edges.map((k) => '<path d="' + line(k) + '" class="br-edge"/>').join('');
        const nodes = t.nodes.map((k) => { const [x, y, label] = N[k]; const tip = Object.values(t.refs).includes(k); return '<circle cx="' + x + '" cy="' + y + '" r="16" class="br-node' + (tip ? ' tip' : '') + '"/><text x="' + x + '" y="' + (y + (y < 150 ? -28 : 42)) + '" class="br-label">' + h.esc(label) + '</text>'; }).join('');
        const byNode = {};
        Object.entries(t.refs).forEach(([ref, k]) => (byNode[k] = byNode[k] || []).push(ref));
        // метка ветки: шрифт 20px (engine.css .br-ref), рамка по длине текста и не за краем рисунка; под верхним рядом, над нижним
        const refs = Object.entries(byNode).map(([k, list]) => { const [x, y] = N[k]; return list.map((ref, j) => {
          const text = (ref === t.head ? 'HEAD → ' : '') + ref, w = Math.round(text.length * 12.2 + 28), rx = Math.min(Math.max(x - w / 2, 6), 714 - w), top = y < 150 ? y + 22 + j * 34 : y - 52 - j * 34;
          return '<g class="br-ref' + (ref === t.head ? ' head' : '') + '"><rect x="' + rx + '" y="' + top + '" width="' + w + '" height="30" rx="8"/><text x="' + (rx + w / 2) + '" y="' + (top + 22) + '">' + h.esc(text) + '</text></g>'; }).join(''); }).join('');
        const term = t.cmd.map((c) => '<div class="gz-cmd">' + (c.startsWith('#') ? '<span class="cm">' + h.esc(c) + '</span>' : '<b>$</b> ' + h.esc(c)) + '</div>').join('') + t.out.map((o) => '<div class="gz-out">' + h.esc(o) + '</div>').join('');
        const file = t.conflict ? h.codeWindow(CONFLICT, { lang: 'html', caption: 'index.html — конфликт', active: [2, 4, 6] }) : t.file ? h.codeWindow(t.file, { lang: 'html', caption: 'index.html — решено', active: [1] }) : '';
        return '<div class="gz-wrap"><div class="gz-left"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="gz-term"><div class="gz-term-head">Terminal · шаг ' + (i + 1) + ' / ' + STEPS.length + '</div>' + term + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="br-right"><svg class="br-graph" viewBox="0 0 720 290">' + edges + nodes + refs + '</svg>' + file + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: работа в команде. Ветка для своей задачи, слияние в main, конфликт и Pull Request с ревью напарника.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. До сих пор каждый работал один в main. Сегодня вдвоём над одним сайтом.' },
      { self: 'Разминка по уроку Git #2: GitHub отклонил push, потому что на сервере есть коммиты, которых нет у вас.\n\nСначала git pull, потом git push. Сегодня таких ситуаций станет больше: вас двое.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Git #2</em>', lead: 'push отклонён.', minutes: 2, lang: 'sh',
        code: '$ git push\n! [rejected] main -> main (fetch first)', question: 'Что сделать?',
        choices: ['git pull, потом git push', 'Удалить репозиторий', 'git init', 'git push --force'], correct: 0,
        explain: 'На GitHub есть новые коммиты. pull забирает их, и только потом push отправит ваши. --force затрёт чужую работу.', notes: 'Голосование.' },
      { self: 'Разминка по уроку Git #1: коммит это снимок проекта в истории. Он сохраняется у вас, на GitHub его отправляет push.\n\nСегодня коммиты будут делать в ветках.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>коммит</em>', lead: 'Урок Git #1: снимок проекта.', minutes: 2,
        lang: 'sh', code: '$ git commit -m "Меню кофейни"', question: 'Что делает эта команда?',
        choices: ['Сохраняет снимок проекта в истории', 'Отправляет на GitHub', 'Удаляет изменения', 'Создаёт ветку'], correct: 0,
        explain: 'Коммит сохраняет снимок у вас на компьютере. На GitHub он попадёт после git push.', notes: 'Голосование.' },
      { self: 'Ветка похожа на свой черновик: каждый пишет свою часть отдельно, а готовое переносят в общий документ.\n\nВ Git черновик это ветка, общий документ это main, а перенос это merge.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Ветка: <em>свой черновик</em>',
        lead: 'Каждый пишет своё, потом переносят в общий.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если двое одновременно пишут в один документ?» Мешают друг другу.' },
      { self: 'Ветка это метка на последнем коммите. Новый коммит двигает текущую ветку, а main остаётся на месте: сайт для всех не ломается.\n\n`git switch -c имя` создаёт ветку и переходит в неё, `git switch main` возвращает.\n\nИмена веток латиницей: feature/menu, fix/footer.',
        id: 'branch', focus: [[2, 3], [3, 3], [4, 4]], type: 'theory', tag: 'тема 1 из 4', section: 'Ветки', title: 'Ветка: <em>параллельная линия</em>',
        lead: 'Своя работа отдельно от main.', minutes: 3, lang: 'sh',
        code: '$ git branch                   # список, * текущая\n$ git switch -c feature/menu   # создать и перейти\n$ git switch main              # вернуться\n$ git branch -d feature/menu   # удалить слитую',
        items: [['Метка', 'Ветка это метка на коммите. Новый коммит двигает её.', 'branch — ветка'], ['Отдельно', 'Пока работа в ветке, в main её нет: сайт не ломается.', 'isolation — изоляция'], ['Имена', '`feature/что-делаю`: латиница, дефисы.', 'naming — именование']],
        notes: 'Покажите в терминале: git branch, звёздочка у текущей.' },
      { self: 'Попробуйте сами: ветка для подвала сайта и возврат в main.', type: 'try', tag: 'пропуски', section: 'Ветки', title: 'Создайте <em>ветку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# ветка для подвала сайта:\n#   имя feature/footer\n#   создать и сразу перейти\n# потом вернуться в main']],
        task: 'Что вписать вместо каждого ___?', how: '$ git switch ___ feature/footer\n$ git switch ___',
        answer: '$ git switch -c feature/footer\n$ git switch main', lines: [['-c', 'создать ветку и перейти в неё.'], ['main', 'вернуться в общую ветку.']],
        notes: 'Доп. вопрос: «как увидеть, где я?» git branch: звёздочка у текущей.' },
      { self: 'Пройдите по шагам граф веток: кружки это коммиты, метки это ветки, HEAD показывает, где вы сейчас. Смотрите, как новый коммит двигает только текущую ветку.', type: 'branches', tag: 'граф', section: 'Ветки', title: 'Ветки <em>на графе</em>', lead: 'Кружки — коммиты, метки — ветки, HEAD — где вы сейчас.', minutes: 3, steps: 7, notes: 'Перед шагом 4 спросите: «что сделает merge, если в main ничего нового?». На шаге 6 читайте маркеры вслух: HEAD — наше, ниже — из ветки.' },
      { self: 'Проверьте себя до объяснения: вы в ветке feature/menu и пишете git merge main. Что произойдёт?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Слияние', title: 'Куда <em>влили</em>?', lead: 'Стоим в feature/menu.', minutes: 2, lang: 'sh',
        code: '$ git branch\n* feature/menu\n  main\n$ git merge main', question: 'Что произошло?',
        choices: ['main влили в feature/menu, а не наоборот', 'Меню попало в main', 'Ошибка', 'Ветки удалились'], correct: 0,
        explain: 'merge вливает указанную ветку в ту, где вы стоите. Чтобы меню попало в main, нужно стоять в main.', notes: 'Голосование до объяснения.' },
      { self: 'Вливают так: сначала переходят туда, куда вливают (main), потом пишут, что вливают: `git merge feature/menu`.\n\nЕсли в main ничего нового не было, Git просто передвигает метку main вперёд. Если менялись обе ветки, Git создаёт коммит слияния.',
        id: 'merge', focus: [[1, 1], [2, 2], [4, 5]], type: 'theory', tag: 'тема 2 из 4', section: 'Слияние', title: 'merge: <em>влить ветку</em>',
        lead: 'Стоим там, куда вливаем.', minutes: 3, lang: 'sh',
        code: '$ git switch main           # куда вливаем\n$ git merge feature/menu    # что вливаем\n\n# в main ничего нового → метка «перепрыгнула»\n# обе ветки менялись → коммит слияния',
        items: [['Направление', 'Стоим в main и вливаем в неё feature.', 'merge — слияние'], ['Что вливаем', 'Имя ветки после merge.', 'source branch — ветка-источник'], ['Два случая', 'Перемотка метки или коммит слияния.', 'fast-forward — перемотка']],
        notes: 'Покажите на графе: до и после merge.' },
      { self: 'Проверьте себя: нужно влить feature/menu в main. Где стоять перед git merge?', type: 'quiz', vote: true, tag: 'проверка', section: 'Слияние',
        title: 'Где <em>стоять</em>?', lead: 'Вливаем меню в main.', minutes: 2, question: 'Где стоять, чтобы влить feature/menu в main?',
        choices: ['В main', 'В feature/menu', 'Неважно', 'На GitHub'], correct: 0,
        explain: 'Стоим там, куда вливаем: git switch main, потом git merge feature/menu.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: вы и напарник поменяли одну и ту же строку h1, каждый в своей ветке. Что будет при слиянии?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Конфликт', title: 'Одна <em>строка</em>', lead: 'Двое поменяли один h1.', minutes: 2,
        question: 'Что сделает Git при слиянии?',
        choices: ['Остановится и спросит, какую строку оставить', 'Оставит последнюю', 'Оставит обе молча', 'Удалит строку'], correct: 0,
        explain: 'Git не знает, чей вариант правильный. Он отмечает место маркерами и ждёт, пока решит человек. Это конфликт, и это нормально.',
        notes: 'Голосование до объяснения.' },
      { self: 'Конфликт отмечен маркерами: между `<<<<<<< HEAD` и `=======` ваш вариант, ниже до `>>>>>>>` вариант из ветки.\n\nРешают так: оставить нужное (можно объединить оба), удалить все три маркера, сохранить.\n\nПотом `git add` и `git commit`: коммит слияния готов.',
        id: 'conflict', focus: [[1, 3], [2, 4], [5, 5]], type: 'theory', tag: 'тема 3 из 4', section: 'Конфликт', title: 'Конфликт: <em>это нормально</em>',
        lead: 'Решает человек, а не Git.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<<<<<<< HEAD\n  <h1>Кофейня Утро ☕</h1>\n=======\n  <h1>Кофейня Утро: с 8:00</h1>\n>>>>>>> feature/title',
        items: [['Маркеры', 'Ваш вариант, граница и вариант из ветки.', 'conflict markers — маркеры конфликта'], ['Решить', 'Оставить нужное, удалить все три маркера.', 'resolve — разрешить'], ['Завершить', '`git add` файл и `git commit`.', 'merge commit — коммит слияния']],
        notes: 'VS Code подсвечивает конфликт и даёт кнопки «Accept Current / Incoming / Both».' },
      { self: 'Проверьте себя: конфликт решили так. Что не так?', type: 'quiz', vote: true, tag: 'проверка', section: 'Конфликт', title: 'Что <em>не так</em>?',
        lead: 'Конфликт «решён».', minutes: 2, lang: 'html',
        code: '<h1>Кофейня Утро ☕ с 8:00</h1>\n=======\n<h1>Кофейня Утро: с 8:00</h1>\n>>>>>>> feature/title', question: 'Что сломано?',
        choices: ['Остались маркеры и лишний h1: они попадут на сайт', 'Всё верно', 'Нужно было удалить ветку', 'Нужен ещё один merge'], correct: 0,
        explain: 'Маркеры это просто текст в файле: если их не удалить, они окажутся на странице. И h1 должен остаться один.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: вы закончили ветку. Как в команде правильно влить её в main?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Команда', title: 'Как <em>в команде</em>?', lead: 'Ветка готова.', minutes: 2, question: 'Как влить ветку в main в команде?',
        choices: ['push ветки и Pull Request с ревью', 'git push --force в main', 'Скинуть файлы в чат', 'Каждому свой репозиторий'], correct: 0,
        explain: 'В команде ветку отправляют на GitHub и просят влить через Pull Request. Напарник смотрит код до того, как он попадёт в main.',
        notes: 'Голосование до объяснения.' },
      { self: 'Pull Request это просьба «влейте мою ветку в main» с описанием и списком изменений.\n\nНапарник делает ревью: читает код, задаёт вопросы, просит поправить. Ошибки ловятся до main.\n\nПосле Merge ветку удаляют, а все делают git switch main и git pull: у всех свежий main.',
        id: 'team', focus: [[3, 4], [5, 6], [7, 9]], type: 'theory', tag: 'тема 4 из 4', section: 'Команда', title: 'Pull Request <em>и ревью</em>',
        lead: 'Влить через проверку напарника.', minutes: 3, lang: 'sh',
        code: '$ git switch -c feature/contacts\n# коммиты в ветке: git add, git commit\n$ git push -u origin feature/contacts\n# на GitHub: Compare & pull request\n# напарник читает код: ревью\n# на GitHub: Merge pull request\n# после слияния у каждого:\n$ git switch main\n$ git pull',
        items: [['Pull Request', 'Просьба влить ветку с описанием изменений.', 'pull request — запрос на слияние'], ['Ревью', 'Напарник читает код и просит поправить.', 'code review — проверка кода'], ['После слияния', 'Ветку удаляют, все делают pull.', 'merged — слито']],
        notes: 'Покажите PR вживую на GitHub: вкладка Files changed и комментарий к строке.' },
      { self: 'Попробуйте сами: отправьте ветку на GitHub, а после слияния обновите main.', type: 'try', tag: 'пропуски', section: 'Команда',
        title: 'Отправьте <em>ветку</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# ветка feature/contacts готова:\n#   отправить её на GitHub\n# после Merge на GitHub:\n#   вернуться в main и забрать новое']],
        task: 'Что вписать вместо каждого ___?', how: '$ git push -u origin ___\n$ git switch main\n$ git ___',
        answer: '$ git push -u origin feature/contacts\n$ git switch main\n$ git pull',
        lines: [['feature/contacts', 'отправляем ветку, а не main.'], ['git pull', 'забрать слитый main с GitHub.']],
        notes: 'Доп. вопрос: «а ветку теперь?» git branch -d feature/contacts.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала git status, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «в какой ветке вы стоите?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Команды пишите во встроенном терминале.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>ветки и конфликт</em>',
        lead: 'Две ветки, слияние, настоящий конфликт и его решение.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: ветка для подвала. Создать ветку, сделать коммит, влить в main и удалить ветку.\n\nПосле каждой команды смотрите git status и git log --oneline.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>ветка для подвала</em>',
        lead: 'Ветка, коммит, слияние, удаление ветки.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Влили не туда', problem: 'Хотели влить готовую ветку меню в main, а main не изменился, зато в ветку приехал main.', ask: 'В какой ветке нужно стоять при merge?', task: 'Влить готовую ветку меню в main.', got: 'main не изменился, а в ветку меню приехал main.', file: 'Terminal', bad: '$ git branch\n* feature/menu\n$ git merge main', good: '$ git switch main\n$ git merge feature/menu', why: 'merge вливает указанную ветку в текущую. Стоим в той, КУДА вливаем.' },
      { title: 'Странные знаки на сайте', problem: 'На сайте видно «<<<<<<< HEAD» и оба варианта заголовка.', ask: 'Что забыли сделать после конфликта?', task: 'На сайте один заголовок.', got: 'На сайте видно «<<<<<<< HEAD» и оба варианта.', file: 'index.html', bad: '<<<<<<< HEAD\n<h1>Кофейня ☕</h1>\n=======\n<h1>Кофейня с 8:00</h1>\n>>>>>>> feature/title', good: '<h1>Кофейня ☕ с 8:00</h1>', why: 'Маркеры — подсказка Git, а не код. Удаляем все три и лишний вариант.' },
      { title: 'main сломан', problem: 'В main лежит недоделанная работа за неделю, сайт сломан.', ask: 'Где нужно было работать?', task: 'В main всегда рабочий сайт.', got: 'В main недоделанная работа за неделю.', file: 'Terminal', bad: '$ git branch\n* main\n# неделю коммитим всё сюда', good: '$ git switch -c feature/contacts\n# коммиты в ветке → PR', why: 'В main — только готовое и проверенное. Каждая задача — своя ветка и Pull Request.' },
      { title: 'Нечего открыть в PR', problem: 'Хотели открыть Pull Request, а ветки на GitHub нет, и push пишет «no upstream branch».', ask: 'Как отправить новую ветку первый раз?', task: 'Открыть Pull Request по новой ветке.', got: 'Ветки на GitHub нет, push: no upstream branch.', file: 'Terminal', bad: '# «открой PR» — а на GitHub ветки нет\n$ git push\nfatal: no upstream branch', good: '$ git push -u origin feature/contacts', why: 'Новую ветку первый раз отправляем с -u и её именем.' },
      { title: 'Работа напарника пропала', problem: 'Отправили свои коммиты — и коммиты напарника исчезли с GitHub.', ask: 'Какая опция всё стёрла?', task: 'Отправить свои коммиты.', got: 'Коммиты напарника исчезли с GitHub.', file: 'Terminal', bad: '$ git push --force\n# коммиты напарника пропали', good: '$ git pull\n$ git push', why: '--force перезаписывает историю на GitHub. Чужая работа исчезает. В команде — никогда.' },
      { title: 'Ветка не удаляется', problem: 'Хотели удалить ветку после работы, а Git пишет «not fully merged».', ask: 'Что Git защищает и что сделать сначала?', task: 'Удалить ветку, работа в ней закончена.', got: 'error: not fully merged.', file: 'Terminal', bad: '$ git branch -d feature/menu\nerror: not fully merged', good: '$ git switch main\n$ git merge feature/menu\n$ git branch -d feature/menu', why: 'Git защищает работу: -d не удалит ветку, которую ещё не влили. Сначала merge.' },
    ],

    practice: {
      joint: {
        title: 'Ветки и конфликт', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Шаги — в <b>TASK.md</b>. Перед каждой командой смотрите, в какой вы ветке: git branch.',
        tasks: [
          ['Основа', 'init · commit · branch', 'урок Git #1'],
          ['Своя ветка', 'switch -c feature/menu', 'НОВОЕ: ветка'],
          ['В main нет', 'switch main', 'НОВОЕ: изоляция'],
          ['Слияние', 'merge feature/menu', 'НОВОЕ: merge'],
          ['Конфликт', 'UU · <<<<<<<', 'НОВОЕ: конфликт'],
          ['Решить', 'add · commit', 'НОВОЕ: merge commit'],
          ['Убрать', 'branch -d', 'НОВОЕ: удалить ветку'],
        ],
      },
      solo: {
        title: 'Ветка для подвала', files: 'TASK.md · index.html', flow: FLOW, tip: 'Шаги — в TASK.md.',
        tasks: [
          ['Основа', 'init · commit', 'main'],
          ['Ветка', 'switch -c feature/footer', 'коммит в ветке'],
          ['Слить и убрать', 'merge · branch -d', 'история'],
        ],
      },
    },

    glossary: [
      ['Ветка', 'branch', '«бранч», «ветка»', 'feature/menu'],
      ['Переключиться', 'switch', '«свитч»', 'git switch main'],
      ['Где вы сейчас', 'HEAD', '«хед»', 'HEAD → main'],
      ['Слияние', 'merge', '«мёрдж», «смёржить»', 'git merge'],
      ['Перемотка', 'fast-forward', '«фаст-форвард»', 'указатель вперёд'],
      ['Коммит слияния', 'merge commit', '«мёрдж-коммит»', 'два родителя'],
      ['Конфликт', 'merge conflict', '«конфликт»', 'UU'],
      ['Маркеры конфликта', 'conflict markers', '«маркеры»', '<<<<<<<'],
      ['Разрешить конфликт', 'resolve', '«разрезолвить»', 'add + commit'],
      ['Запрос на слияние', 'Pull Request', '«пиар», «пулл-реквест»', 'PR #1'],
      ['Проверка кода', 'code review', '«ревью»', 'approve'],
      ['Ветка задачи', 'feature branch', '«фича-ветка»', 'feature/contacts'],
      ['Перезаписать', 'force push', '«форс-пуш»', 'нельзя'],
      ['Удалённая ветка', 'remote branch', '«ремоут-ветка»', 'origin/main'],
    ],

    summary: [
      ['Ветка', 'branch', ['Указатель на последний коммит.', '`git switch -c feature/…` — создать и перейти.', '`git branch` — список, * — текущая.']],
      ['Слияние', 'merge', ['Стоим в main → `git merge feature/…`.', 'Нет нового в main — перемотка.', 'Иначе — коммит слияния.']],
      ['Конфликт', 'conflict', ['Обе ветки правили одну строку.', 'Маркеры: <<<<<<< ======= >>>>>>>.', 'Выбрать, удалить маркеры, add, commit.']],
      ['Pull Request', 'PR', ['push ветки → Compare & pull request.', 'Ревью напарника.', 'Merge → все делают pull.']],
      ['Уборка', 'cleanup', ['`git branch -d` — удалить слитую.', '`git push origin --delete …` — на GitHub.', '-d не удалит неслитую.']],
      ['Правила команды', 'teamwork', ['Задача — своя ветка.', 'В main — через PR.', 'Сначала pull, потом push; без --force.']],
    ],
    exceptions: [
      'merge вливает указанную ветку в ТЕКУЩУЮ.',
      'Пока работа в ветке, в main её нет — это нормально.',
      'Маркеры конфликта — не код: удалить все три.',
      'После решения конфликта: add и commit, иначе слияние не завершено.',
      'Новую ветку первый раз пушим с -u и её именем.',
      'git push --force стирает чужую работу.',
      'branch -d не удалит неслитую ветку — и правильно.',
      'После слияния PR все делают git pull в main.',
      'Конфликт возникает только при правках одних и тех же строк.',
      'Перед новой веткой — switch main и pull: стартуем со свежего.',
    ],
  };
})();
