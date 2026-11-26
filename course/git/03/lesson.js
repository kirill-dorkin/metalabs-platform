/* Git #3. Работа в команде — ветки, switch, merge, конфликт, Pull Request. */
(() => {
  // Свой вид «Ветки»: граф коммитов (SVG) с указателями веток и HEAD; справа внизу — терминал или файл с конфликтом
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
    track: 'git', n: 3, title: 'Работа в команде',
    materials: {
      joint: { title: 'Вместе: ветки и конфликт', files: ['TASK.md', 'index.html'] },
      solo: { title: 'Самостоятельно: ветка для подвала', files: ['TASK.md', 'index.html'] },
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
      h1: 'Каждый —<br><span>в своей ветке</span>',
      sub: 'Как двум людям работать над одним сайтом и не мешать друг другу: ветки, слияние, конфликты и Pull Request с ревью.',
      pills: ['branch', 'switch -c', 'merge', 'конфликт', '<<<<<<<', 'Pull Request', 'ревью', 'pull → push'],
      caption: 'git branch',
      html: '<svg class="br-cover" viewBox="0 0 360 170"><path d="M30 120 H330 M110 120 Q150 120 170 60 H250 Q270 60 290 120" fill="none" stroke="currentColor" stroke-width="5"/><g style="fill:var(--accent)" stroke="#1d1f24" stroke-width="4"><circle cx="30" cy="120" r="13"/><circle cx="110" cy="120" r="13"/><circle cx="200" cy="60" r="13"/><circle cx="200" cy="120" r="13"/><circle cx="290" cy="120" r="13"/></g><text x="215" y="40" font-family="monospace" font-size="16" fill="currentColor">feature</text><text x="300" y="150" font-family="monospace" font-size="16" fill="currentColor">main</text></svg>',
    },
    end: {
      h1: 'Ветка — для задачи.<br><em>main — для готового.</em>',
      p: 'Ветка — указатель на коммит. switch -c создаёт и переключает, merge вливает. Если две ветки правили одну строку — конфликт: выбираем вариант, убираем маркеры, add и commit. В команде вливают через Pull Request с ревью. Сначала pull, потом push.',
      tags: ['git switch -c feature/…', 'git merge', '<<<<<<< ======= >>>>>>>', 'Pull Request', 'pull → push'],
      next: 'Проект в паре: сайт из нескольких страниц — каждый в своей ветке, PR, ревью и публикация на GitHub Pages.',
    },

    views: {
      // SVG-граф коммитов с указателями веток; справа внизу — терминал или файл
      branches(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const line = (k) => { const [a, b] = E[k], [x1, y1] = N[a], [x2, y2] = N[b]; return y1 === y2 ? 'M' + x1 + ' ' + y1 + ' H' + x2 : 'M' + x1 + ' ' + y1 + ' C' + (x1 + 70) + ' ' + y1 + ' ' + (x2 - 70) + ' ' + y2 + ' ' + x2 + ' ' + y2; };
        const edges = t.edges.map((k) => '<path d="' + line(k) + '" class="br-edge"/>').join('');
        const nodes = t.nodes.map((k) => { const [x, y, label] = N[k]; const tip = Object.values(t.refs).includes(k); return '<circle cx="' + x + '" cy="' + y + '" r="16" class="br-node' + (tip ? ' tip' : '') + '"/><text x="' + x + '" y="' + (y + (y < 150 ? -28 : 42)) + '" class="br-label">' + h.esc(label) + '</text>'; }).join('');
        const byNode = {};
        Object.entries(t.refs).forEach(([ref, k]) => (byNode[k] = byNode[k] || []).push(ref));
        const refs = Object.entries(byNode).map(([k, list]) => { const [x, y] = N[k]; return list.map((ref, j) => '<g class="br-ref' + (ref === t.head ? ' head' : '') + '"><rect x="' + (x - 100) + '" y="' + (y + (y < 150 ? 22 + j * 30 : -52 - j * 30)) + '" width="200" height="26" rx="8"/><text x="' + x + '" y="' + (y + (y < 150 ? 40 + j * 30 : -34 - j * 30)) + '">' + (ref === t.head ? 'HEAD → ' : '') + h.esc(ref) + '</text></g>').join(''); }).join('');
        const term = t.cmd.map((c) => '<div class="gz-cmd">' + (c.startsWith('#') ? '<span class="cm">' + h.esc(c) + '</span>' : '<b>$</b> ' + h.esc(c)) + '</div>').join('') + t.out.map((o) => '<div class="gz-out">' + h.esc(o) + '</div>').join('');
        const file = t.conflict ? h.codeWindow(CONFLICT, { lang: 'html', caption: 'index.html — конфликт', active: [2, 4, 6] }) : t.file ? h.codeWindow(t.file, { lang: 'html', caption: 'index.html — решено', active: [1] }) : '';
        return '<div class="gz-wrap"><div class="gz-left"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="gz-term"><div class="gz-term-head">Terminal · шаг ' + (i + 1) + ' / ' + STEPS.length + '</div>' + term + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="br-right"><svg class="br-graph" viewBox="0 0 720 290">' + edges + nodes + refs + '</svg>' + file + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что это?', cols: 4,
        items: [['* main', 'вы в main', 'element'], ['switch -c', 'создать и перейти', 'element'], ['UU index.html', 'конфликт', 'error'], ['<<<<<<< HEAD', 'ваш вариант', 'string'],
          ['=======', 'граница вариантов', 'string'], ['>>>>>>> feature', 'вариант из ветки', 'string'], ['Pull Request', 'просьба влить', 'element'], ['branch -d', 'удалить ветку', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Третий урок Git — командная работа. После него пара может делать один сайт. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок Git #2</em>', lead: 'Утро в команде.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git push\n! [rejected] main -> main (fetch first)', question: 'Что сделать?', choices: ['git pull, потом git push', 'Удалить репозиторий', 'git init', 'git push --force'], correct: 0,
        explain: 'На GitHub есть чужие коммиты: сначала забрать, потом отправить. А чтобы меньше мешать друг другу — ветки.', notes: 'push --force перезаписывает чужую работу. В команде — нельзя.' },
      { type: 'theory', tag: 'ветки', section: 'Ветки', title: 'Ветка — <em>параллельная линия</em>', lead: 'Каждая задача — в своей ветке. main — только готовое.', minutes: 4, lang: 'html', file: 'Terminal', codeTitle: 'TERMINAL',
        code: '$ git branch                   # список, * — текущая\n$ git switch -c feature/menu   # создать и перейти\n$ git switch main              # вернуться\n$ git branch -d feature/menu   # удалить слитую',
        items: [['Указатель', 'Ветка — просто метка на последнем коммите. Новый коммит двигает текущую ветку.', 'branch — ветка'], ['Изоляция', 'Пока работа в ветке, в main её нет: сайт для всех не ломается.', 'isolation — изоляция'], ['Имена', '`feature/что-делаю`: feature/menu, fix/footer. Латиница, дефисы.', 'naming — именование']],
        notes: 'В старых версиях вместо switch — checkout. В чужих инструкциях встретится git checkout -b — это то же самое.' },
      { type: 'branches', tag: 'граф', section: 'Ветки', title: 'Ветки <em>на графе</em>', lead: 'Кружки — коммиты, метки — ветки, HEAD — где вы сейчас.', minutes: 8, steps: 7, notes: 'Перед шагом 4 спросите: «что сделает merge, если в main ничего нового?». На шаге 6 читайте маркеры вслух: HEAD — наше, ниже — из ветки.' },
      { type: 'theory', tag: 'merge', section: 'Слияние', title: 'merge — <em>влить ветку</em>', lead: 'Сливаем ВЕТКУ в ту, где стоим.', minutes: 3, lang: 'html', file: 'Terminal',
        code: '$ git switch main           # куда вливаем\n$ git merge feature/menu    # что вливаем\n\n# в main ничего нового → указатель «перепрыгнул»\n# обе ветки менялись → коммит слияния',
        items: [['Направление', 'Стоим в main и вливаем feature в неё. Наоборот — получится не то.', 'merge — слияние'], ['Fast-forward', 'В main ничего нового — Git просто передвигает указатель.', 'fast-forward — перемотка'], ['Коммит слияния', 'Обе ветки двигались — Git создаёт коммит с двумя родителями.', 'merge commit — коммит слияния']],
        notes: '' },
      { type: 'theory', tag: 'конфликт', section: 'Конфликт', title: 'Конфликт — <em>это нормально</em>', lead: 'Две ветки поменяли одну строку. Git спрашивает вас.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<<<<<<< HEAD\n  <h1>Кофейня Утро ☕</h1>\n=======\n  <h1>Кофейня Утро — с 8:00</h1>\n>>>>>>> feature/title',
        items: [['Маркеры', '`<<<<<<< HEAD` — ваш вариант, `=======` — граница, `>>>>>>>` — вариант из ветки.', 'conflict markers — маркеры конфликта'], ['Решить', 'Оставить нужное (можно объединить оба), удалить ВСЕ три маркера, сохранить.', 'resolve — разрешить'], ['Завершить', '`git add` файл и `git commit` — коммит слияния готов.', 'merge commit — коммит слияния']],
        notes: 'VS Code подсвечивает конфликт и даёт кнопки Accept Current / Incoming / Both — удобно, но сначала научитесь руками.' },
      { type: 'theory', tag: 'pull request', section: 'Pull Request', title: 'Pull Request и <em>ревью</em>', lead: 'В команде в main напрямую не пишут.', minutes: 4, lang: 'html', file: 'GitHub',
        code: '1. git switch -c feature/contacts\n2. коммиты в ветке\n3. git push -u origin feature/contacts\n4. GitHub: Compare & pull request\n5. напарник смотрит код — ревью\n6. Merge pull request\n7. все: git switch main · git pull',
        items: [['Pull Request', 'Просьба «влейте мою ветку в main» с описанием и списком изменений.', 'pull request — запрос на слияние'], ['Ревью', 'Напарник читает код, задаёт вопросы, просит поправить. Ошибки ловятся до main.', 'code review — проверка кода'], ['После слияния', 'Ветку удаляем, все делают pull — у всех свежий main.', 'merged — слито']],
        notes: 'В GitLab то же самое называется Merge Request.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Куда <em>влили</em>?', lead: 'Хотели влить меню в main.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git branch\n* feature/menu\n  main\n$ git merge main', question: 'Что произошло?', choices: ['main влили в feature/menu — а не наоборот', 'Меню попало в main', 'Ошибка', 'Ветки удалились'], correct: 0,
        explain: 'merge вливает указанную ветку в ТЕКУЩУЮ. Сначала git switch main, потом git merge feature/menu.', notes: '' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Конфликт «решили» и закоммитили.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<h1>Кофейня Утро ☕ с 8:00</h1>\n=======\n<h1>Кофейня Утро — с 8:00</h1>\n>>>>>>> feature/title', question: 'Что сломано?', choices: ['Остались маркеры и лишний h1 — они попадут на сайт', 'Всё верно', 'Нужно было удалить ветку', 'Нужен ещё один merge'], correct: 0,
        explain: 'Удалить нужно ВСЕ маркеры и лишний вариант. Проверка: grep -c "<<<<<<<\\|>>>>>>>" — должно быть 0.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что это <em>значит</em>?', lead: 'Вывод git, маркеры и слова из GitHub.', minutes: 3, notes: '' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Что пошло <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Первый вопрос всегда: «в какой вы ветке?» — git branch.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>ветки и конфликт</em>', lead: 'Две ветки, слияние, настоящий конфликт и его решение.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>ветка для подвала</em>', lead: 'Ветка, коммит, слияние, удаление ветки.', minutes: 15, notes: 'Подсказка: «в какой вы ветке? куда вливаем?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают командную работу.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: ветка, Pull Request и слияние. Ссылку на PR прислать на платформе. Напомните про тест урока в ml-quiz.' },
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
