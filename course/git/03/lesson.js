/* Git #3. Работа в команде
   Переделан 27.11 по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»): пять тем вместо
   четырёх (конфликт разделён: откуда он и как его решить), у каждой настоящий код с выводом терминала, проверенным в git;
   «без кода» на примере меню кофейни (меню на стене это main, черновик это ветка); граф веток разделён на два слайда по темам.
   01.01.2027 вместо «Печатаем код» проект урока «Дом на дереве», домашнее по ступени 3 с конфликтом (docs/PRACTICE.md). */
(() => {
  const N = { A: [120, 200, 'Сайт кофейни'], B: [280, 90, 'Раздел меню'], C: [450, 90, 'Время в заголовке'], D: [450, 200, 'Кофе в заголовке'], M: [600, 200, 'Объединили'] };
  const E = { AB: ['A', 'B'], BC: ['B', 'C'], BD: ['B', 'D'], CM: ['C', 'M'], DM: ['D', 'M'] };
  const CONFLICT = '<<<<<<< HEAD\n<h1>Кофейня Утро ☕</h1>\n=======\n<h1>Кофейня Утро: с 8:00</h1>\n>>>>>>> feature/title';
  // Шаги графа; слайд показывает часть шагов: from (с нуля) и steps (сколько). Вывод команд сверен с git 23.12
  const STEPS = [
    { nodes: ['A'], edges: [], refs: { main: 'A' }, head: 'main', cmd: ['git branch'], out: ['* main'], say: 'Один коммит и одна ветка main. Ветка это метка на последнем коммите.', term: 'branch — ветка' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'A', 'feature/menu': 'B' }, head: 'feature/menu', cmd: ['git switch -c feature/menu', '# добавили меню, add и commit', 'git branch'], out: ['* feature/menu', '  main'], say: '`git switch -c` создал ветку и перешёл в неё. Новый коммит сдвинул только feature/menu, main стоит на месте.', term: 'switch — переключиться' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'A', 'feature/menu': 'B' }, head: 'main', cmd: ['git switch main', 'git log --format=%s'], out: ['Сайт кофейни'], say: 'Вернулись в main: в файлах нет меню. Работа лежит в ветке и никому не мешает.', term: 'HEAD — где вы сейчас' },
    { nodes: ['A', 'B'], edges: ['AB'], refs: { main: 'B', 'feature/menu': 'B' }, head: 'main', cmd: ['git merge feature/menu', 'git log --format=%s'], out: ['Раздел меню', 'Сайт кофейни'], say: '`git merge` влил ветку. В main не было нового, поэтому метка main просто сдвинулась вперёд.', term: 'fast-forward — перемотка' },
    { nodes: ['A', 'B', 'C', 'D'], edges: ['AB', 'BC', 'BD'], refs: { main: 'D', 'feature/title': 'C' }, head: 'main', cmd: ['# в feature/title: h1 «: с 8:00»', '# в main: h1 «☕»'], out: [], say: 'Две ветки разошлись: каждая по-своему поменяла одну и ту же строку h1.', term: 'diverged — разошлись' },
    { nodes: ['A', 'B', 'C', 'D'], edges: ['AB', 'BC', 'BD'], refs: { main: 'D', 'feature/title': 'C' }, head: 'main', conflict: true, cmd: ['git merge feature/title', 'git status --short'], out: ['CONFLICT (content): Merge conflict in index.html', 'UU index.html'], say: 'Git не знает, какой вариант оставить. Он остановился и записал в файл оба варианта с маркерами.', term: 'merge conflict — конфликт слияния' },
    { nodes: ['A', 'B', 'C', 'D', 'M'], edges: ['AB', 'BC', 'BD', 'CM', 'DM'], refs: { main: 'M', 'feature/title': 'C' }, head: 'main', cmd: ['# оставили одну строку, маркеры стёрли', 'git add index.html', 'git commit -m "Объединили заголовки"'], out: [], file: '<h1>Кофейня Утро ☕ с 8:00</h1>', say: 'Оставили одну строку, стёрли маркеры, затем add и commit. Коммит слияния соединил две ветки.', term: 'merge commit — коммит слияния' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Терминал: <b>Terminal → New Terminal</b> (Ctrl+`)', 'Команда → <b>Enter</b> → сверить вывод по «Проверьте:» в TASK.md'];

  window.LESSON = {
    track: 'git', n: 3, title: 'Работа в команде', standard: 2,
    materials: {
      joint: { title: 'Практика: ветки и конфликт', files: ['TASK.md', 'index.html'] },
      solo: { title: 'Дополнительно: две ветки без конфликта', files: ['TASK.md', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: ветка и Pull Request', files: ['TASK.md', 'index.html'] },
    },
    platform: {
      homework: `«Ветка и Pull Request»

Сайт барбершопа. Работаете, как в настоящей команде: каждую задачу делаете в своей ветке и вливаете в main через Pull Request. Во второй задаче ту же строку с ценой поправит владелец, и вы решите настоящий конфликт.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code, терминал: Terminal → New Terminal (на Windows Git Bash).
2. Нужен вход в GitHub (урок Git #2).
3. Шаги в TASK.md. Готовых команд там нет: вспоминайте сами, шпаргалка SUMMARY.md лежит рядом. Команды Git #1 и Git #2 есть в шпаргалках тех уроков.
4. После каждого шага сверяйте ответ терминала по «Проверьте:».

Что нужно сделать (6 шагов):
• выложить сайт на GitHub;
• страница контактов в ветке feature/contacts;
• первый Pull Request: прочитать свой код и влить;
• забрать main и удалить ветку;
• новая цена в ветке и правка владельца в той же строке: конфликт;
• решить конфликт и влить ветку вторым Pull Request.

Бонус: часы работы ещё одним Pull Request, с комментарием одногруппника.

В конец TASK.md впишите ответы на 3 вопроса и ссылки на оба Pull Request: преподаватель откроет их на GitHub.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Создать ветку для своей задачи', 'branch', 'Ветка хранит работу отдельно: main не меняется, пока её не влили'],
        ['Влить готовую ветку в main', 'merge', 'Стоим в main и вливаем готовую ветку: `git merge feature/menu`'],
        ['Объяснить, откуда берётся конфликт слияния', 'conflict', 'Конфликт бывает, когда две ветки по-разному поменяли одну строку'],
        ['Решить конфликт слияния', 'fix', 'Оставить нужное, стереть три маркера, затем `git add` и `git commit`'],
        ['Влить ветку через Pull Request с ревью', 'team', 'push ветки, Pull Request, ревью, Merge на GitHub, у себя `git pull`'],
      ],
    },
    end: {
      next: 'Git #4: проект в паре, каждый в своей ветке, PR, ревью и публикация на GitHub Pages.',
    },

    // «Без кода» (шаблон движка scene): меню кофейни на стене это main, черновик это ветка, перенос на стену это merge.
    // Команд Git здесь нет: их класс угадывает на следующем слайде «Где меню?», рисунок не должен подсказывать ответ
    scene: { main: { steps: [
      { art: 'board', rows: [['Латте', '250'], ['Чай', '120']], label: 'Меню на стене', say: 'Меню на стене видят все гости. Его не стирают и не правят, пока новое не готово.' },
      { art: 'form', title: 'ЧЕРНОВИК', rows: [['Латте', '250 сом'], ['Чай', '120 сом'], ['Какао', '180 сом']], edit: 3, label: 'Свой черновик', say: 'Бариста пишет новое меню на отдельном листе и добавляет какао. Гости в это время видят старое меню.' },
      { art: 'board', rows: [['Латте', '250'], ['Чай', '120'], ['Какао', '180']], mark: 3, label: 'Перенесли на стену', say: 'Черновик проверили и перенесли на стену, теперь какао видят все гости. В Git такой перенос называют слиянием.' },
    ], sum: 'Меню на стене это main, черновик это ветка. main не меняется, пока ветку не влили.', term: 'branch — ветка' } },

    guess: {
      // думаем ДО объяснения: у каждой карточки свой вопрос и «почему»; вывод сверен с git 23.12
      branch: {
        lang: 'sh', prompt: 'что произойдёт?', cols: 2,
        items: [
          ['$ git branch\n* main', 'в main', 'string', 'В какой ветке вы сейчас?', 'Звёздочка стоит у ветки, где вы сейчас. Пока ветка одна: main.'],
          ['$ git switch -c feature/menu', 'создаст и перейдёт', 'string', 'Что сделает команда?', '`-c` от слова create, «создать». Git создаёт ветку feature/menu и сразу переводит вас в неё.'],
          ['# в feature/menu добавили меню\n# и сделали commit\n$ git switch main', 'меню нет', 'error', 'Есть ли меню в index.html?', 'Коммит с меню лежит в ветке feature/menu. В main его нет, пока ветку не влили.'],
          ['$ git switch feature/menu', 'меню на месте', 'boolean', 'А теперь меню есть?', 'Без `-c` команда переходит в ветку, которая уже есть. Git кладёт в папку файлы этой ветки, меню снова на месте.'],
        ],
      },
    },

    views: {
      // SVG-граф коммитов с указателями веток; справа внизу — терминал или файл
      branches(s, st, h) {
        const from = s.from || 0, n = s.steps || STEPS.length - from, i = Math.max(0, Math.min(st.step || 0, n - 1)), t = STEPS[from + i];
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
        const file = t.conflict ? h.codeWindow(CONFLICT, { lang: 'html', caption: 'index.html: конфликт', active: [1, 3, 5] }) : t.file ? h.codeWindow(t.file, { lang: 'html', caption: 'index.html: решено', active: [1] }) : '';
        return '<div class="gz-wrap"><div class="gz-left"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="gz-term"><div class="gz-term-head">Terminal · шаг ' + (i + 1) + ' / ' + n + '</div>' + term + '</div>' + h.stepButtons(i, n) + '</div>'
          // слайд без окна файла (шаги 1–3): граф занимает всю высоту колонки, справа внизу не остаётся пустого места
          + '<div class="br-right"><svg class="br-graph" viewBox="0 0 720 290"' + (STEPS.slice(from, from + n).some((x) => x.conflict || x.file) ? '' : ' style="flex:1;min-height:0"') + '>' + edges + nodes + refs + '</svg>' + file + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: работа в команде. Ветка для своей задачи, слияние в main, конфликт и его решение, Pull Request с ревью напарника.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. До сих пор каждый работал один и сразу в main. Сегодня над одним сайтом работают двое, и у каждого своя ветка.' },
      { self: 'Разминка по уроку Git #2: GitHub отклонил push, потому что на сервере есть коммиты, которых нет у вас.\n\nСначала git pull, потом git push. Если Git ответит «divergent branches», напишите `git pull --no-rebase --no-edit`: соединить обе истории слиянием, `--no-edit` берёт готовое сообщение. Сегодня вас двое, и такое будет случаться чаще.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Git #2</em>', lead: 'push отклонён.', minutes: 2, lang: 'sh',
        code: '$ git push\n! [rejected] main -> main (fetch first)', question: 'Что сделать?',
        choices: ['git pull, потом git push', 'Удалить репозиторий', 'git init', 'git push --force'], correct: 0,
        explain: 'На GitHub есть новые коммиты напарника. pull забирает их, после этого push отправит ваши. Git спросил, как соединить истории (divergent branches)? Напишите `git pull --no-rebase --no-edit`. --force стёр бы чужую работу.', notes: 'Голосование. Кто выбрал --force, не стыдите: к нему вернёмся в теме про Pull Request.' },
      { self: 'Разминка по уроку Git #1: `git log --format=%s` печатает подписи коммитов, новые сверху.\n\nСегодня так же будем проверять, попал ли коммит из ветки в main.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>журнал</em>', lead: 'Урок Git #1: история коммитов.', minutes: 1,
        lang: 'sh', code: '$ git log --format=%s\nМеню кофейни\nСайт кофейни', question: 'Какой коммит сделали последним?',
        choices: ['Меню кофейни', 'Сайт кофейни', 'Порядок случайный', 'По журналу не узнать'], correct: 0,
        explain: 'Новые коммиты в журнале сверху. После слияния так же увидим коммит из ветки в журнале main.', notes: 'Голосование. Спросите: «а где самый первый коммит?» Внизу.' },
      { self: 'Пример из жизни. Меню кофейни на стене видят все гости. Новое меню бариста сначала пишет на отдельном листе, а на стену переносит готовое.\n\nВ Git меню на стене это main, черновик это ветка, а перенос это `git merge`.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Ветка: <em>работа отдельно от main</em>',
        lead: 'Новое меню пишут на листе, а не на стене.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если стереть меню на стене и полдня писать новое прямо там?» Гости полдня видят недописанное меню. С сайтом так же: пока работа не готова, main не трогают.' },

      // ── Тема 1. Ветка
      { self: 'Эти команды ещё не объясняли. Подумайте, что произойдёт, и только потом откройте карточку: под ответом объяснение.',
        type: 'guess', demo: 'branch', tag: 'как думаете', section: 'Ветки', title: 'Где <em>меню</em>?', lead: 'Сначала ваш вариант, потом откроем ответ.', minutes: 2,
        notes: 'Карточки по одной: класс отвечает, потом открываете. На третьей многие говорят «меню пропало». Оно не пропало, оно в ветке: это показывает четвёртая карточка.' },
      { self: 'Ветка это отдельная линия коммитов. `git switch -c feature/menu` создаёт ветку и переводит вас в неё. Коммиты теперь ложатся в неё: Git пишет имя ветки в квадратных скобках.\n\n`git switch main` возвращает в main. Файлы в папке меняются на версию main, меню в них нет. Оно не пропало, оно лежит в ветке.\n\nИмена веток пишут латиницей по задаче: feature/menu, fix/footer.',
        id: 'branch', focus: [[1, 4], [5, 8], [9, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Ветки', title: 'Ветка: <em>своя линия</em>',
        lead: 'main не меняется.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: "$ git branch\n* main\n$ git switch -c feature/menu\nSwitched to a new branch 'feature/menu'\n$ git add index.html\n$ git commit -m \"Раздел меню\"\n[feature/menu cbd7321] Раздел меню\n 1 file changed, 1 insertion(+)\n$ git switch main\nSwitched to branch 'main'",
        items: [['Создать', '`git switch -c` создаёт ветку и переходит в неё.', 'branch — ветка'], ['Коммит', 'Скобки показывают ветку коммита.', 'feature branch — ветка задачи'], ['Вернуться', '`git switch main`: в папке файлы main, без меню.', 'switch — переключиться']],
        notes: 'Покажите вживую: git branch, звёздочка у текущей. После git switch main откройте index.html: меню нет. git switch feature/menu: меню вернулось. Это снимает страх «работа пропала».' },
      { self: 'То же на картинке. Кружки это коммиты, метки это ветки, HEAD показывает, где вы сейчас. Смотрите: новый коммит двигает только ту ветку, где вы стоите.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'branches', from: 0, steps: 3, tag: 'граф', section: 'Ветки', title: 'Ветка <em>на графе</em>', lead: 'Кружки это коммиты, метки это ветки.', minutes: 2,
        notes: 'На шаге 2 спросите: «какая метка сдвинулась?» Только feature/menu. На шаге 3: «где HEAD?» У main, и меню в файлах нет.' },
      { self: 'Попробуйте сами: ветка для подвала сайта и возврат в main.', type: 'try', tag: 'пропуски', section: 'Ветки', title: 'Создайте <em>ветку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# ветка для подвала сайта:\n#   имя feature/footer\n#   создать и сразу перейти\n# потом вернуться в main']],
        task: 'Что вписать вместо каждого ___?', how: '$ git switch ___ feature/footer\n$ git switch ___',
        answer: '$ git switch -c feature/footer\n$ git switch main', lines: [['-c', 'создать ветку и перейти в неё.'], ['main', 'вернуться в общую ветку.']],
        notes: 'Доп. вопрос: «как увидеть, где я?» git branch: звёздочка у текущей.' },

      // ── Тема 2. Слияние
      { self: 'Проверьте себя до объяснения: вы в ветке feature/menu и пишете git merge main. Что делает эта команда?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Слияние', title: 'Куда <em>влили</em>?', lead: 'Стоим в feature/menu.', minutes: 2, lang: 'sh',
        code: '$ git branch\n* feature/menu\n  main\n$ git merge main', question: 'Что делает команда?',
        choices: ['Вливает main в feature/menu', 'Вливает меню в main', 'Удаляет ветку main', 'Отправляет меню на GitHub'], correct: 0,
        explain: 'merge вливает названную ветку в ту, где вы стоите. Здесь main не менялся, Git ответит Already up to date, и меню в main не попадёт.', notes: 'Голосование до объяснения. Многие думают, что merge сам знает, куда вливать. Он вливает всегда в текущую ветку.' },
      { self: 'Вливают так: сначала переходят туда, куда вливают (main), потом пишут, что вливают: `git merge feature/menu`.\n\nВ main с тех пор ничего нового не было, поэтому Git просто сдвинул метку main вперёд. Это называется fast-forward, перемотка. Если бы main тоже менялся, Git сделал бы отдельный коммит слияния.\n\nПроверка: `git log --format=%s` в main показывает коммит из ветки.',
        id: 'merge', focus: [[1, 2], [3, 7], [8, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'Слияние', title: 'merge: <em>влить ветку</em>',
        lead: 'Стоим там, куда вливаем.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: "$ git switch main\nSwitched to branch 'main'\n$ git merge feature/menu\nUpdating fde7bcf..cbd7321\nFast-forward\n index.html | 1 +\n 1 file changed, 1 insertion(+)\n$ git log --format=%s\nРаздел меню\nСайт кофейни",
        items: [['Куда', 'Сначала переходим в ветку, которая примет работу.', 'merge — слияние'], ['Что', 'После `git merge` имя готовой ветки. Fast-forward: main сдвинулся вперёд.', 'fast-forward — перемотка'], ['Проверить', 'В журнале main теперь «Раздел меню».', 'history — история']],
        notes: 'Вернитесь к слайду «Ветка на графе», шаг 3, и спросите: куда перепрыгнет метка main после merge? На «Раздел меню». Строки Updating и Fast-forward читать дословно не нужно: главное, что ошибки нет.' },
      { self: 'Проверьте себя: нужно влить feature/menu в main. Где стоять перед git merge?', type: 'quiz', vote: true, tag: 'проверка', section: 'Слияние',
        title: 'Где <em>стоять</em>?', lead: 'Вливаем меню в main.', minutes: 1, question: 'Где стоять, чтобы влить feature/menu в main?',
        choices: ['В main', 'В feature/menu', 'Неважно', 'На GitHub'], correct: 0,
        explain: 'Стоим там, куда вливаем: git switch main, потом git merge feature/menu.', notes: 'Голосование.' },

      // ── Тема 3. Откуда конфликт
      { self: 'Проверьте себя до объяснения: вы и напарник поменяли одну и ту же строку h1, каждый в своей ветке. Что будет при слиянии?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Конфликт', title: 'Одна <em>строка</em>', lead: 'Двое поменяли один h1.', minutes: 2,
        question: 'Что сделает Git при слиянии?',
        choices: ['Остановится и спросит, какую строку оставить', 'Оставит строку из последнего коммита', 'Молча оставит обе строки', 'Удалит строку'], correct: 0,
        explain: 'Git не знает, чей вариант правильный. Он отмечает место маркерами и ждёт, пока решит человек. Это конфликт слияния.',
        notes: 'Голосование до объяснения.' },
      { self: 'Две ветки по-своему поменяли одну и ту же строку h1. При слиянии Git не знает, какой вариант правильный. Он останавливается, пишет CONFLICT, а `git status --short` помечает файл буквами UU.\n\nВ файле оба варианта, между ними маркеры. От `<<<<<<< HEAD` до `=======` ваш вариант: из ветки, где вы стоите. От `=======` до `>>>>>>> feature/title` вариант из ветки, которую вливаете.\n\nКонфликт ничего не ломает: Git ждёт, какую строку вы оставите.',
        id: 'conflict', focus: [[1, 6], [7, 9], [9, 11]], type: 'theory', tag: 'тема 3 из 5', section: 'Конфликт', title: 'Конфликт <em>слияния</em>',
        lead: 'Решает человек.', minutes: 3, lang: 'sh',
        code: [['Terminal', '$ git merge feature/title\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n$ git status --short\nUU index.html'], ['index.html', CONFLICT + '\n<p>Кофе с собой.</p>']],
        items: [['Стоп', 'Обе ветки поменяли h1: Git ждёт вас.', 'conflict — конфликт'], ['Ваш вариант', 'Выше `=======`: строка из main.', 'HEAD — где вы сейчас'], ['Из ветки', 'Ниже `=======`: строка из feature/title.', 'conflict markers — маркеры конфликта']],
        notes: 'Прочитайте маркеры вслух, показывая строки: «HEAD это мы, main; ниже то, что пришло из ветки». Строка Automatic merge failed это подсказка самого Git: исправьте конфликт и сделайте commit, это следующая тема. Если ветки меняли строки далеко друг от друга или разные файлы, Git сольёт сам. Соседние строки тоже дают конфликт.' },
      { self: 'Проверьте себя: вы стоите в main и вливаете feature/title. Где в файле ваш вариант строки?', type: 'quiz', vote: true, tag: 'проверка', section: 'Конфликт',
        title: 'Где <em>ваш вариант</em>?', lead: 'Стоим в main, вливаем feature/title.', minutes: 2, lang: 'html', file: 'index.html', code: CONFLICT,
        question: 'Где строка из main?', choices: ['Между <<<<<<< HEAD и =======', 'Между ======= и >>>>>>>', 'Ниже строки >>>>>>>', 'Git её удалил'], correct: 0,
        explain: 'HEAD это ветка, где вы стоите, здесь main. Ниже ======= строка из feature/title. Как оставить одну, разберём дальше.',
        notes: 'Голосование. Потом спросите: «а какую строку оставить?» Решаем сами, можно объединить обе. Это следующая тема.' },

      // ── Тема 4. Решить конфликт
      { self: 'Решают конфликт в редакторе. Оставляют нужное: один вариант или оба вместе, как здесь. Все три маркера (`<<<<<<<`, `=======`, `>>>>>>>`) стирают: это пометки Git, на странице им не место.\n\n`git add index.html` говорит Git: конфликт в файле решён. `git commit` создаёт коммит слияния, и слияние закончено.\n\n`git log --format=%s --graph` рисует историю линиями: видно, где ветки разошлись и где сошлись в коммите слияния.',
        id: 'fix', focus: [[1, 2], [3, 5], [6, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Решить конфликт', title: 'Решить <em>конфликт</em>',
        lead: 'Маркеры стереть.', minutes: 3, lang: 'sh',
        code: [['index.html', '<h1>Кофейня Утро ☕ с 8:00</h1>\n<p>Кофе с собой.</p>'], ['Terminal', '$ git add index.html\n$ git commit -m "Объединили заголовки"\n[main d3bc6a1] Объединили заголовки\n$ git log --format=%s --graph\n*   Объединили заголовки\n|\\  \n| * Время в заголовке\n* | Кофе в заголовке\n|/  \n* Раздел меню\n* Сайт кофейни']],
        items: [['Оставить нужное', 'Одна строка h1, все три маркера стёрты.', 'resolve — разрешить'], ['add и commit', '`git add`, потом `git commit`: слияние готово.', 'merge commit — коммит слияния'], ['Граф', '`--graph` рисует, где ветки разошлись и сошлись.', 'graph — граф']],
        notes: 'VS Code над конфликтом показывает кнопки Accept Current Change (своё), Accept Incoming Change (из ветки), Accept Both Changes (оба). После кнопки проверьте глазами, что маркеров не осталось. Граф читайте снизу вверх: линия раздвоилась после «Раздел меню» и сошлась в «Объединили заголовки».' },
      { self: 'Проверьте себя: конфликт решили так. Что не так?', type: 'quiz', vote: true, tag: 'проверка', section: 'Решить конфликт', title: 'Что <em>не так</em>?',
        lead: 'Конфликт «решён».', minutes: 2, lang: 'html', file: 'index.html',
        code: '<h1>Кофейня Утро ☕ с 8:00</h1>\n=======\n<h1>Кофейня Утро: с 8:00</h1>\n>>>>>>> feature/title', question: 'Что сломано?',
        choices: ['Остались маркеры и лишний h1: они попадут на сайт', 'Всё верно', 'Нужно было удалить ветку', 'Нужен ещё один merge'], correct: 0,
        explain: 'Маркеры это обычный текст в файле: если их не стереть, они окажутся на странице. И h1 должен остаться один.', notes: 'Голосование. Спросите: «как проверить, что маркеров нет?» Поиск по файлу: Ctrl+F, <<<<<<<.' },
      { optional: true, self: 'Слияние и конфликт на картинке. Шаг 1: merge, когда в main нет нового. Шаги 2, 3 и 4: ветки разошлись, конфликт и коммит слияния, который соединяет две линии.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'branches', from: 3, steps: 4, tag: 'граф', section: 'Решить конфликт', title: 'Слияние <em>на графе</em>', lead: 'Две линии сходятся в коммите слияния.', minutes: 2,
        notes: 'Если осталось время. На шаге 3 читайте маркеры вслух: HEAD это мы, ниже вариант из ветки. На шаге 4 покажите: в коммит слияния входят две линии, выходит одна.' },

      // ── Тема 5. Pull Request
      { self: 'Проверьте себя до объяснения: вы закончили ветку. Как в команде правильно влить её в main?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Pull Request', title: 'Как <em>в команде</em>?', lead: 'Ветка готова.', minutes: 2, question: 'Как влить ветку в main в команде?',
        choices: ['push ветки и Pull Request с ревью', 'git push --force в main', 'Скинуть файлы в чат', 'Каждому свой репозиторий'], correct: 0,
        explain: 'В команде ветку отправляют на GitHub и просят влить через Pull Request. Напарник смотрит код до того, как он попадёт в main.',
        notes: 'Голосование до объяснения.' },
      { self: 'Pull Request (PR) это просьба на GitHub: «влейте мою ветку в main». В нём видно описание и все изменённые строки.\n\nСначала ветку отправляют: `git push -u origin feature/contacts`. Потом на GitHub жмут Compare & pull request. Напарник открывает вкладку Files changed, читает код и пишет замечания: это ревью. Ошибку находят до того, как она попала в main.\n\nПосле Merge на GitHub новый main лежит только там. У себя: `git switch main` и `git pull`. Ветка больше не нужна: `git branch -d` удаляет её у себя, `git push origin --delete` на GitHub.',
        id: 'team', focus: [[1, 3], [4, 6], [7, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Pull Request', title: 'Pull Request <em>и ревью</em>',
        lead: 'Влить через проверку.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '$ git switch -c feature/contacts\n# сделали страницу: git add, git commit\n$ git push -u origin feature/contacts\n# GitHub: Compare & pull request → Create\n# напарник: ревью, Approve\n# GitHub: Merge pull request\n$ git switch main\n$ git pull\n$ git branch -d feature/contacts\n$ git push origin --delete feature/contacts',
        items: [['Отправить', 'Сначала ветка уходит на GitHub.', 'push — отправить'], ['Pull Request', 'Просьба влить ветку; напарник делает ревью.', 'code review — проверка кода'], ['После Merge', 'Забрать свежий main и удалить ветку.', 'pull — забрать']],
        notes: 'Покажите PR вживую на GitHub: вкладка Files changed, комментарий к строке, кнопка Merge pull request. Правило команды: в main никто не пишет напрямую, только через PR. И никакого git push --force: он стирает чужие коммиты.' },
      { self: 'Попробуйте сами: отправьте ветку на GitHub, а после слияния обновите main.', type: 'try', tag: 'пропуски', section: 'Pull Request',
        title: 'Отправьте <em>ветку</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'sh',
        code: [['задача', '# ветка feature/contacts готова:\n#   отправить её на GitHub\n# после Merge на GitHub:\n#   вернуться в main и забрать новое']],
        task: 'Что вписать вместо каждого ___?', how: '$ git push -u origin ___\n$ git switch main\n$ git ___',
        answer: '$ git push -u origin feature/contacts\n$ git switch main\n$ git pull',
        lines: [['feature/contacts', 'отправляем ветку, а не main.'], ['git pull', 'забрать слитый main с GitHub.']],
        notes: 'Доп. вопрос: «а ветку теперь?» git branch -d feature/contacts.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала git status, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «в какой ветке вы стоите?»' },
      { type: 'type', project: 'Дом на дереве', tag: 'проект урока', section: 'Практика', title: 'Дом <em>на дереве</em>', lead: 'Печатаете команды и сразу видите ответ Git.', minutes: 13,
        self: 'Нажмите «Собрать проект»: команды печатают поверх бледного образца, после каждого шага видно, что ответил Git. Ответы записаны заранее, их дал настоящий Git.\n\nВ конце скачайте сайт и выполните команды у себя: в доме зажгутся фонари, а небо станет закатом из двух цветов. Потом переходите из ветки в ветку и обновляйте страницу: сайт меняется на глазах.',
        notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. На шаге «В main пока темно» спросите: «фонари пропали?» Нет, они в своей ветке. На шаге «Конфликт» пусть скажут до ответа, чей цвет стоит выше =======: тот, что в main.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. Команды пишите во встроенном терминале.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>ветки и конфликт</em>',
        lead: 'Две ветки, слияние, настоящий конфликт и его решение.', minutes: 27, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: две ветки меняют разные файлы. Влейте обе в main: конфликта не будет, Git соединит их сам.\n\nПосле каждой команды смотрите `git status` и `git log --format=%s`. В конце `git log --format=%s --graph` покажет, где линии разошлись и сошлись.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>две ветки без конфликта</em>',
        lead: 'Ветки меняют разные файлы, Git соединяет их сам.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Влили не туда', problem: 'Хотели влить готовую ветку меню в main, а main не изменился.', ask: 'В какой ветке нужно стоять при merge?', task: 'Влить готовую ветку меню в main.', got: 'main не изменился, Git ответил Already up to date.', file: 'Terminal', bad: '$ git branch\n* feature/menu\n  main\n$ git merge main\nAlready up to date.', good: '$ git switch main\n$ git merge feature/menu', why: 'merge вливает названную ветку в текущую. Стоим в той, куда вливаем.' },
      { title: 'Странные знаки на сайте', problem: 'На сайте видно «<<<<<<< HEAD» и оба варианта заголовка.', ask: 'Что забыли сделать после конфликта?', task: 'На сайте один заголовок.', got: 'На сайте видно «<<<<<<< HEAD» и оба варианта.', file: 'index.html', bad: '<<<<<<< HEAD\n<h1>Кофейня Утро ☕</h1>\n=======\n<h1>Кофейня Утро: с 8:00</h1>\n>>>>>>> feature/title', good: '<h1>Кофейня Утро ☕ с 8:00</h1>', why: 'Маркеры это пометки Git, а не код страницы. Стираем все три и лишний вариант.' },
      { title: 'main сломан', problem: 'В main лежит недоделанная работа за неделю, сайт сломан.', ask: 'Где нужно было работать?', task: 'В main всегда рабочий сайт.', got: 'В main недоделанная работа за неделю.', file: 'Terminal', bad: '$ git branch\n* main\n# неделю коммитим всё сюда', good: '$ git switch -c feature/contacts\n# коммиты в ветке, потом Pull Request', why: 'В main только готовое и проверенное. Каждая задача: своя ветка и Pull Request.' },
      { title: 'Нечего открыть в PR', problem: 'Хотели открыть Pull Request, а ветки на GitHub нет, и push пишет «no upstream branch».', ask: 'Как отправить новую ветку первый раз?', task: 'Открыть Pull Request по новой ветке.', got: 'Ветки на GitHub нет, push: no upstream branch.', file: 'Terminal', bad: '$ git push\nfatal: The current branch feature/contacts\nhas no upstream branch.', good: '$ git push -u origin feature/contacts', why: 'Новую ветку первый раз отправляем с -u, origin и её именем.' },
      { title: 'Работа напарника пропала', problem: 'Отправили свои коммиты, и коммиты напарника исчезли с GitHub.', ask: 'Какая опция всё стёрла?', task: 'Отправить свои коммиты.', got: 'Коммиты напарника исчезли с GitHub.', file: 'Terminal', bad: '$ git push --force\n# коммиты напарника пропали', good: '$ git pull --no-rebase --no-edit\n$ git push', why: '--force заменяет историю на GitHub вашей. Чужая работа исчезает. В команде так не делают.' },
      { title: 'Ветка не удаляется', problem: 'Хотели удалить ветку после работы, а Git пишет «not fully merged».', ask: 'Что Git защищает и что сделать сначала?', task: 'Удалить ветку, работа в ней закончена.', got: 'error: … is not fully merged.', file: 'Terminal', bad: "$ git branch -d feature/menu\nerror: The branch 'feature/menu'\nis not fully merged.", good: '$ git switch main\n$ git merge feature/menu\n$ git branch -d feature/menu', why: 'Git защищает работу: -d не удалит ветку, которую ещё не влили. Сначала merge.' },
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
        title: 'Две ветки без конфликта', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Шаги — в TASK.md.',
        tasks: [
          ['Основа', 'init · commit', 'main'],
          ['Две ветки', 'feature/city · feature/color', 'разные файлы'],
          ['Слить обе', 'merge · branch -d', 'log --graph'],
        ],
      },
    },

    glossary: [
      ['Ветка', 'branch', '«бранч», «ветка»', 'feature/menu'],
      ['Переключиться', 'switch', '«свитч»', 'git switch main'],
      ['Где вы сейчас', 'HEAD', '«хед»', 'HEAD → main'],
      ['Слияние', 'merge', '«мёрдж», «смёржить»', 'git merge'],
      ['Перемотка', 'fast-forward', '«фаст-форвард»', 'метка main вперёд'],
      ['Коммит слияния', 'merge commit', '«мёрдж-коммит»', 'две линии в одну'],
      ['Конфликт', 'merge conflict', '«конфликт»', 'UU'],
      ['Маркеры конфликта', 'conflict markers', '«маркеры»', '<<<<<<<'],
      ['Разрешить конфликт', 'resolve', '«разрезолвить»', 'add + commit'],
      ['Запрос на слияние', 'Pull Request', '«пиар», «пулл-реквест»', 'PR #1'],
      ['Проверка кода', 'code review', '«ревью»', 'approve'],
      ['Ветка задачи', 'feature branch', '«фича-ветка»', 'feature/contacts'],
      ['Перезаписать', 'force push', '«форс-пуш»', 'нельзя'],
      ['Удалённая ветка', 'remote branch', '«ремоут-ветка»', 'origin/main'],
      ['Граф веток', 'graph', '«граф»', 'git log --graph'],
    ],

    summary: [
      ['Ветка', 'branch', ['Отдельная линия коммитов, main не меняется.', '`git switch -c feature/…`: создать и перейти.', '`git branch`: список веток, * у текущей.']],
      ['Слияние', 'merge', ['Стоим в main: `git merge feature/…`.', 'В main нет нового: перемотка (fast-forward).', 'Проверка: `git log --format=%s`.']],
      ['Конфликт', 'conflict', ['Две ветки поменяли одну строку.', 'Git пишет CONFLICT, файл помечен UU.', 'Выше ======= ваш вариант, ниже из ветки.']],
      ['Решить конфликт', 'resolve', ['Оставить нужное, стереть `<<<<<<<`, `=======`, `>>>>>>>`.', '`git add` файл, потом `git commit`.', '`git log --format=%s --graph`: линии веток.']],
      ['Pull Request', 'PR', ['`git push -u origin feature/…`.', 'На GitHub: PR, ревью напарника, Merge.', 'У себя: `git switch main`, `git pull`.']],
      ['Уборка и правила', 'teamwork', ['`git branch -d`: удалить слитую ветку.', '`git push origin --delete …`: на GitHub.', 'В main только через PR, без --force.']],
    ],
    exceptions: [
      'merge вливает названную ветку в ТЕКУЩУЮ.',
      'Пока работа в ветке, в main её нет: так и задумано.',
      'Маркеры конфликта это пометки Git: стереть все три.',
      'После решения конфликта: add и commit, иначе слияние не завершено.',
      'Новую ветку первый раз отправляют с -u и её именем.',
      'git push --force стирает чужую работу.',
      'branch -d не удалит неслитую ветку, и это защита.',
      'После слияния PR все делают git pull в main.',
      'Конфликт бывает, когда правили одну и ту же или соседние строки.',
      'Перед новой веткой: switch main и pull, стартуем со свежего.',
    ],
  };
})();
