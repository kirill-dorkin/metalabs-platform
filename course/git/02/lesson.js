/* Git #2. GitHub и Pages — remote, push, pull, clone, README, публикация сайта. По эталону js/20–22 и git/01 (25.11). */
(() => {
  // Свой вид «Компьютер ↔ GitHub»: коммиты на компьютере, на GitHub и на втором компьютере; терминал шага
  const C1 = 'Сайт кофейни', C2 = 'Описание проекта', C3 = 'Update README.md';
  const STEPS = [
    { me: [C1, C2], gh: null, two: null, cmd: ['git log --format=%s'], out: [C2, C1], say: 'История есть только у вас на компьютере. Сломается ноутбук — пропадёт и она.', term: 'local repository — локальный репозиторий' },
    { me: [C1, C2], gh: [], two: null, cmd: ['# github.com → New repository', 'git remote add origin https://github.com/aigul/coffee-site.git', 'git remote'], out: ['origin'], say: 'На GitHub создали пустой репозиторий и связали с ним папку. `origin` — короткое имя для длинного адреса.', term: 'remote — удалённый репозиторий' },
    { me: [C1, C2], gh: [C1, C2], two: null, flow: 'push', cmd: ['git push -u origin main', 'git status -sb'], out: ['## main...origin/main'], say: '`git push` — отправить коммиты на GitHub. Теперь копия истории в облаке, `main` совпадает с `origin/main`.', term: 'push — отправить' },
    { me: [C1, C2], gh: [C1, C2], two: null, pages: true, cmd: ['# Settings → Pages → main / (root) → Save'], out: ['https://aigul.github.io/coffee-site/'], say: 'GitHub Pages публикует файлы из репозитория как сайт. Бесплатно, по ссылке — можно отправить друзьям.', term: 'GitHub Pages — хостинг сайтов' },
    { me: [C1, C2], gh: [C1, C2, C3], two: null, pages: true, cmd: ['# правка README на сайте GitHub', 'git fetch', 'git status -sb'], out: ['## main...origin/main [behind 1]'], say: 'Кто-то поправил README прямо на GitHub. Ваша копия отстала на один коммит: `behind 1`.', term: 'behind — отстаёт' },
    { me: [C1, C2, C3], gh: [C1, C2, C3], two: null, pages: true, flow: 'pull', cmd: ['git pull', 'git log --format=%s'], out: [C3, C2, C1], say: '`git pull` — забрать новые коммиты с GitHub. Правило команды: перед работой — pull.', term: 'pull — забрать' },
    { me: [C1, C2, C3], gh: [C1, C2, C3], two: [C1, C2, C3], pages: true, flow: 'clone', cmd: ['git clone https://github.com/aigul/coffee-site.git', 'cd coffee-site', 'git log --format=%s'], out: [C3, C2, C1], say: '`git clone` — скачать репозиторий целиком, со всей историей. Так проект попадает на новый компьютер или к напарнику.', term: 'clone — клонировать' },
  ];
  const FLOW = ['ZIP → папка в <b>VS Code</b>, вход в GitHub', 'Терминал: <b>Terminal → New Terminal</b>', 'Команда → <b>Enter</b> → сверить с «Проверьте:»'];

  // Без кода, один экран: сохранения в облаке против флешки с архивами (продолжение «сохранений в игре» из Git #1)
  const LIFE = [
    ['☁️', 'Сохранения в облаке', 'Прошли уровень дома, а вечером продолжили у друга: игра сама скачала сохранение из облака. Сломался компьютер — прогресс цел.', 'git push · git pull', 'save'],
    ['💾', 'Флешка с архивами', 'Носим проект на флешке и пересылаем архивы в чате. Флешку забыли — работы нет. Какой архив последний — не понять.', 'сайт_финал_2.zip', 'copy'],
  ];
  const LIFE_CSS = '<style>.rf-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px}'
    + '.rf{--c:var(--good);display:flex;flex-direction:column;justify-content:center;gap:16px;padding:26px 30px;border-radius:22px;border:2.5px solid var(--c);background:color-mix(in srgb,var(--c) 7%,var(--surface))}.rf.copy{--c:var(--warn)}'
    + '.rf i{font-style:normal;font-size:64px}.rf b{font-size:34px}.rf p{margin:0;font-size:25px;line-height:1.4}.rf code{align-self:flex-start;font:700 24px var(--mono,monospace);padding:6px 16px;border-radius:12px;background:var(--surface);border:2px solid var(--c)}'
    + '@media (max-width:760px){.rf-cols{grid-template-columns:1fr}.rf i{font-size:44px}.rf b{font-size:26px}.rf p{font-size:19px}.rf code{font-size:17px}}</style>';

  window.LESSON = {
    track: 'git', n: 2, title: 'GitHub и Pages', standard: 2,
    methods: ['git remote', 'git push', 'git status -sb', 'git fetch', 'git pull', 'git clone', 'README', 'GitHub Pages'],
    materials: {
      joint: { title: 'Вместе: сайт кофейни в интернете', files: ['TASK.md', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: второй компьютер', files: ['TASK.md', 'index.html'] },
      homework: { title: 'Домашнее задание: сайт в интернете', files: ['TASK.md', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Сайт в интернете»

Публикуем сайт барбершопа: история в Git, репозиторий на GitHub, сайт на GitHub Pages по ссылке. Правку на сайте GitHub забираем через pull, свою правку отправляем через push — и сайт обновляется сам.

Как делать:
1. Нужен аккаунт на github.com и вход в VS Code (Accounts → Sign in with GitHub).
2. Скачайте homework.zip и распакуйте. Откройте папку в VS Code, терминал — Terminal → New Terminal.
3. Шаги — в TASK.md. Вместо <логин> — ваш логин GitHub.
4. В каждом шаге: «Что» — что сделать, «Зачем» — для чего, «Как» — заготовка (вместо ___ впишите своё). После каждой команды сверяйте вывод по «Проверьте:».

Что нужно сделать (6 шагов):
• локальная история и .gitignore;
• README со ссылкой на сайт;
• репозиторий на GitHub и push;
• включить GitHub Pages;
• правка на GitHub → pull;
• своя правка → push.

В конце TASK.md письменно ответьте на 3 вопроса. В ответе на платформе пришлите ссылку на сайт.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Сайт —<br><span>по ссылке</span>',
      sub: 'Отправляем историю проекта на GitHub, чтобы она не потерялась и была у всей команды, и публикуем сайт на GitHub Pages — бесплатно, за пару минут.',
      goals: [
        ['Отправить коммиты в репозиторий на GitHub', 'push', "`git push` отправляет коммиты на GitHub"],
        ['Забрать чужие коммиты с GitHub', 'pull', "`git pull` забирает новые коммиты с GitHub"],
        ['Скачать проект со всей историей на другой компьютер', 'clone', "`git clone` скачивает проект со всей историей"],
        ['Опубликовать сайт по ссылке через GitHub Pages', 'pages', "Pages показывает сайт из ветки main по ссылке"],
        ['Описать проект в файле README', 'pages', "README объясняет, что за проект, и даёт ссылку на сайт"],
      ],
    },
    end: {
      next: 'Git: работа в команде — ветки, слияние, конфликты и Pull Request.',
    },

    views: {
      // Без кода: пример из жизни
      life(s, st, h) {
        return LIFE_CSS + '<div class="rf-cols">' + LIFE.map(([i, b, p, code, cls]) => '<div class="rf ' + cls + '"><i>' + i + '</i><b>' + h.esc(b) + '</b><p>' + h.esc(p) + '</p><code>' + h.esc(code) + '</code></div>').join('') + '</div>'
          + '<div class="mem-step">' + h.rich('GitHub — облако для истории Git: `push` отправляет коммиты туда, `pull` забирает их оттуда. Работать можно с любого компьютера.') + h.term('remote — удалённый репозиторий') + '</div>';
      },
      // Три машины: мой компьютер, GitHub (+ Pages), второй компьютер; терминал шага слева
      remote(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const chain = (list, empty) => (list && list.length ? list.slice().reverse().map((c, k) => '<span class="gz-commit' + (k === 0 ? ' head' : '') + '"><i></i>' + h.esc(c) + '</span>').join('') : '<span class="gz-empty">' + empty + '</span>');
        const box = (cls, title, en, list, empty, extra) => '<div class="gh-box ' + cls + (list === null ? ' off' : '') + '"><b>' + title + '</b><em>' + en + '</em><div class="gz-commits">' + (list === null ? '<span class="gz-empty">' + empty + '</span>' : chain(list, 'пусто')) + '</div>' + (extra || '') + '</div>';
        const term = t.cmd.map((c) => '<div class="gz-cmd">' + (c.startsWith('#') ? '<span class="cm">' + h.esc(c) + '</span>' : '<b>$</b> ' + h.esc(c)) + '</div>').join('') + t.out.map((o) => '<div class="gz-out">' + h.esc(o) + '</div>').join('');
        const arrow = { push: 'push →', pull: '← pull', clone: 'clone →' }[t.flow] || '';
        return '<div class="gz-wrap"><div class="gz-left"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="gz-term"><div class="gz-term-head">Terminal · шаг ' + (i + 1) + ' / ' + STEPS.length + '</div>' + term + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="gh-map">' + box('me', 'Мой компьютер', 'main', t.me, '')
          + '<div class="gh-arrow' + (t.flow ? ' on' : '') + '">' + (t.flow === 'clone' ? '' : arrow) + '</div>'
          + box('gh', 'GitHub', 'origin/main', t.gh, 'репозитория ещё нет', t.pages ? '<div class="gh-pages">🌐 aigul.github.io/coffee-site/</div>' : '')
          + '<div class="gh-arrow' + (t.flow === 'clone' ? ' on' : '') + '">' + (t.flow === 'clone' ? arrow : '') + '</div>'
          + box('two', 'Второй компьютер', 'напарник · ноутбук', t.two, 'проекта пока нет') + '</div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      push: {
        lang: 'sh', prompt: 'что произойдёт?', cols: 2,
        items: [
          ['$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git', 'имя для адреса', 'string', 'Что такое `origin`?', 'Короткое имя для длинного адреса репозитория на GitHub. Дальше пишем `origin`, а не адрес.'],
          ['$ git remote -v', 'адрес origin', 'element', 'Что покажет `git remote -v`?', 'Связи с адресами: куда `push` отправит коммиты и откуда `pull` их заберёт.'],
          ['$ git push -u origin main', 'коммиты на GitHub', 'boolean', 'Что сделает `git push`?', 'Отправит коммиты ветки main в репозиторий origin. `-u` запомнит эту связь.'],
          ['$ git status -sb\n## main...origin/main [ahead 1]', 'ещё не отправили', 'number', 'Что значит `ahead 1`?', 'У вас есть коммит, которого ещё нет на GitHub. Пора `git push`.'],
        ],
      },
      pull: {
        lang: 'sh', prompt: 'что это значит?', cols: 2,
        items: [
          ['$ git fetch\n$ git status -sb\n## main...origin/main [behind 1]', 'на GitHub новее', 'number', 'Что значит `behind 1`?', 'На GitHub есть один коммит, которого нет у вас. Ваша копия отстала.'],
          ['$ git pull', 'забрать новое', 'boolean', 'Что сделает `git pull`?', 'Скачает новые коммиты с GitHub и добавит их в вашу ветку.'],
          ['$ git fetch', 'только узнать', 'element', 'Поменяет ли `git fetch` ваши файлы?', 'Нет. `fetch` только узнаёт, что нового на GitHub. Файлы меняет `pull`.'],
          ['$ git push\n! [rejected] (non-fast-forward)', 'сначала pull', 'error', 'Почему GitHub отказал?', 'На GitHub есть чужие коммиты. Сначала заберите их, потом отправляйте свои.'],
        ],
      },
      clone: {
        lang: 'sh', prompt: 'что будет?', cols: 2,
        items: [
          ['$ git clone \\\n    https://github.com/aigul/coffee-site.git', 'папка coffee-site', 'element', 'Что появится на компьютере?', 'Новая папка coffee-site: все файлы и вся история с GitHub.'],
          ['$ git clone …\n$ git status', 'not a git repository', 'error', 'Почему Git не видит репозиторий?', '`clone` создал новую папку, а терминал остался снаружи. Нужно `cd coffee-site`.'],
          ['$ cd coffee-site\n$ git remote', 'origin', 'string', 'Что ответит `git remote`?', '`origin` настроен сам: клон помнит, откуда его скачали.'],
          ['$ cd coffee-site\n$ git log --format=%s', 'вся история', 'boolean', 'Сколько коммитов будет в клоне?', 'Все до одного: `clone` скачивает историю целиком, а не только файлы.'],
        ],
      },
      pages: {
        lang: 'sh', prompt: 'что откроется?', cols: 2,
        items: [
          ['логин: aigul\nрепозиторий: coffee-site', 'aigul.github.io/coffee-site/', 'string', 'Какой адрес у сайта на Pages?', 'логин.github.io/имя-репозитория/. Адрес github.com/… — страница репозитория, а не сайт.'],
          ['coffee-site/\n  site.html\n  style.css', 'текст README или 404', 'error', 'Что откроется по ссылке?', 'Pages ищет index.html. Его нет — показывает README или ошибку 404.'],
          ['# правка → commit → push', 'сайт обновится сам', 'boolean', 'Что будет с сайтом?', 'Через минуту-две Pages соберёт новую версию. Загружать файлы вручную не нужно.'],
          ['README.md\n# Кофейня Утро', 'описание проекта', 'element', 'Где GitHub покажет README?', 'На главной странице репозитория, под списком файлов. Это визитка проекта.'],
        ],
      },
    },

    slides: [
      { self: 'Сегодня — второй урок Git: история проекта переезжает на GitHub, а сайт получает ссылку. На обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.\n\nНужен аккаунт на github.com с подтверждённой почтой и вход в VS Code: Accounts (значок человечка слева внизу) → Sign in with GitHub.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Второй из четырёх уроков Git. Прочитайте вслух 4 пункта «вы сможете». Проверьте ДО урока: у всех есть аккаунт GitHub и подтверждена почта — без этого push не пройдёт.' },

      { self: 'Разминка по уроку Git #1: коммит берёт только то, что лежит в индексе. Здесь `git add` забыли, поэтому Git ничего не сохранит и ответит «nothing added to commit».\n\nСегодня такие коммиты отправим на GitHub.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>коммит</em>', lead: 'Git #1: поменяли style.css.', minutes: 2, lang: 'sh', file: 'Terminal',
        code: '$ git status --short\n M style.css\n$ git commit -m "Цвет кнопок"', question: 'Что сохранит commit?', choices: ['Ничего: style.css не в индексе', 'Только style.css', 'Все файлы папки', 'Только подпись'], correct: 0,
        explain: 'Коммит берёт индекс: сначала `git add style.css`, потом `git commit`. Сегодня история «переезжает» на GitHub.', notes: 'Голосование с устройств. 30–70% верных — минута обсудить с соседом и переголосовать.' },
      { self: 'Вся история проекта живёт в скрытой папке `.git` на вашем компьютере. Сломался ноутбук — пропала и история, и сайт.\n\nСегодня положим копию истории на GitHub: тогда её можно забрать на любой компьютер.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Ноутбук <em>сломался</em>', lead: 'Вся история проекта была в папке .git.', minutes: 2, lang: 'sh', file: 'моя папка',
        code: 'coffee-site/\n  .git/         # вся история\n  index.html\n  style.css', question: 'Что останется от истории?', choices: ['Ничего: она была только на этом компьютере', 'Git восстановит её из интернета', 'Останется последний коммит', 'GitHub сохранил её сам'], correct: 0,
        explain: 'Git хранит историю только в папке `.git` на вашем компьютере. Нет компьютера — нет истории. Копию в облаке надо отправить самим: это и есть `git push`.', notes: 'Спросите, у кого пропадала работа вместе с телефоном или ноутбуком. К этому и ведём: нужна копия не на этом компьютере.' },

      { self: 'Прежде чем писать команды — картинка из жизни. В игре сохранения бывают в облаке: прошли уровень дома, а у друга игра сама скачала прогресс.\n\nФлешка с архивами так не умеет: забыли её — работы нет, а какой архив последний, не понять.\n\nGitHub — облако для истории Git. `git push` отправляет коммиты туда, `git pull` забирает их оттуда. Git — программа на компьютере, GitHub — сайт, где эти истории хранят.',
        type: 'life', id: 'life', tag: 'без кода', section: 'Идея', title: 'Сохранения <em>в облаке</em>', lead: 'Играли дома, продолжили у друга.', minutes: 2, notes: 'Без кода. Спросите: «почему у друга игра продолжилась с того же места?» Сохранение лежало в облаке — это и есть GitHub. Напомните: Git — программа, GitHub — сайт.' },

      // ── тема 1: связать и отправить
      { self: 'Это новые команды — их ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.',
        type: 'guess', demo: 'push', tag: 'как думаете', section: 'Отправить', title: 'Куда <em>уйдут коммиты</em>?', lead: 'Эти команды ещё не объясняли. Сначала ваш вариант — потом откроем ответ.', minutes: 2,
        notes: 'Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Потом откройте и прочитайте вслух строку «почему».' },
      { self: 'Сначала на github.com создаём новый репозиторий — пустым, без галочки README: история у нас уже есть.\n\n`git remote add origin адрес` — связать папку с ним. `origin` — короткое имя для длинного адреса; `git remote -v` покажет сам адрес.\n\n`git push -u origin main` — отправить ветку main на GitHub. `-u` запоминает связь, поэтому дальше хватает просто `git push`.\n\n`git status -sb` — состояние ветки: `## main...origin/main` без пометок значит, что у вас и на GitHub одно и то же.',
        focus: [[1, 2], [3, 5], [6, 8], [10, 11]], id: 'push', type: 'theory', tag: 'тема 1 из 4', section: 'Отправить', title: 'remote и push — <em>отправить историю</em>', lead: 'Связываем папку с пустым репозиторием на GitHub, коммиты уходят туда.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '# github.com → New repository → coffee-site\n# Public, БЕЗ галочки README → Create\n$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git\n$ git remote -v            # проверить адрес\n$ git push -u origin main  # первый раз\n$ git status -sb\n## main...origin/main\n\n# дальше — после каждого коммита\n$ git push',
        items: [['Пустой репозиторий', 'История уже есть у вас — создаём без README, иначе на GitHub появится свой коммит.', 'new repository — новый репозиторий'], ['origin', 'Короткое имя адреса. `git remote -v` покажет сам адрес.', 'remote — удалённый репозиторий'], ['push -u', 'Отправить main и запомнить связь. Дальше хватит `git push`.', 'push — отправить']],
        notes: 'Вход: VS Code → Accounts → Sign in with GitHub. Пароль аккаунта в терминале не работает — GitHub его давно запретил. Покажите кнопку «Code» на GitHub: оттуда копируют адрес.' },
      { self: 'Подумайте, что вписать вместо каждого ___, и сверьте с «Проверкой». Настоящий push сделаем вместе в практике: там у каждого будет свой репозиторий на GitHub.',
        type: 'try', tag: 'заполните пропуски', section: 'Отправить', title: 'Отправить <em>на GitHub</em>', lead: 'Какие команды вместо ___? Сначала вслух, потом решение.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '# на GitHub создан пустой coffee-site\n$ git log --format=%s\nОписание проекта\nСайт кофейни',
        task: 'Свяжите папку с репозиторием https://github.com/aigul/coffee-site.git под именем origin, отправьте ветку main и посмотрите состояние ветки.',
        how: '$ git remote ___ origin \\\n    https://github.com/aigul/coffee-site.git\n$ git ___ -u origin main\n$ git status ___', answer: '$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git\n$ git push -u origin main\n$ git status -sb',
        expect: ['## main...origin/main'],
        lines: [['git remote add origin …', 'связь с репозиторием на GitHub под именем origin.'], ['git push -u origin main', 'коммиты ушли на GitHub, связь запомнилась.'], ['## main...origin/main', 'без ahead и behind: у вас и на GitHub одно и то же.']],
        notes: 'Спросите 2–3 человек, что вписать. Доп. вопрос: «что будет, если завтра сделать ещё коммит и написать просто git push?» — отправится, -u уже запомнил связь.' },
      { self: 'Проверьте себя: репозиторий на GitHub создали с галочкой README, а потом отправляют туда свою историю. Почему GitHub отказал?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Отправить', title: 'Что <em>не так</em>?', lead: 'Создали на GitHub репозиторий с README и отправляют свою историю.', minutes: 2, lang: 'sh', file: 'Terminal',
        code: '$ git push -u origin main\n! [rejected]  main -> main (fetch first)\nUpdates were rejected because the remote\ncontains work that you do not have locally.', question: 'Почему отказ?', choices: ['На GitHub уже есть коммит с README, которого нет у вас', 'Неверный пароль', 'Нет интернета', 'Нельзя отправлять в main'], correct: 0,
        explain: 'На GitHub своя история (коммит с README), у вас — своя. Проще всего создавать репозиторий пустым. Или сначала `git pull`.', notes: 'Голосование с устройств. Если разброс — минута с соседом и переголосовать.' },

      // ── тема 2: у кого новее и забрать
      { self: 'Новые команды: `git fetch` и `git pull`. Подумайте, что они делают, и только потом откройте карточки.',
        type: 'guess', demo: 'pull', tag: 'как думаете', section: 'Забрать', title: 'У кого <em>новее</em>?', lead: 'Сначала ваш вариант — потом откроем ответ.', minutes: 2,
        notes: 'Главная карточка — rejected: на GitHub чужие коммиты, сначала pull.' },
      { self: 'Кто-то отправил коммит на GitHub или поправил файл прямо на сайте. У вас его пока нет.\n\n`git fetch` — узнать, что нового на GitHub; ваши файлы он не трогает. После него `git status -sb` пишет `[behind 1]`: вы отстали на один коммит.\n\n`git pull` — забрать новые коммиты и добавить в вашу ветку. После него история совпадает с GitHub.\n\nНаоборот бывает `[ahead 1]`: у вас есть коммит, которого нет на GitHub, — пора `git push`. Правило команды: перед работой — pull, после коммита — push.',
        focus: [[1, 4], [5, 9]], id: 'pull', type: 'theory', tag: 'тема 2 из 4', section: 'Забрать', title: 'fetch и pull — <em>забрать новое</em>', lead: 'Кто-то отправил коммит на GitHub: узнаём и скачиваем его.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '# напарник отправил правку на GitHub\n$ git fetch                # узнать, что нового\n$ git status -sb\n## main...origin/main [behind 1]\n$ git pull                 # забрать\n$ git log --format=%s\nUpdate README.md\nОписание проекта\nСайт кофейни',
        items: [['behind · ahead', 'behind — на GitHub новее, нужен pull. ahead — у вас новее, нужен push.', 'tracking — отслеживание'], ['fetch', 'Только узнаёт, что нового на GitHub. Файлы не меняет.', 'fetch — получить сведения'], ['pull', 'Забирает новые коммиты в вашу ветку. Перед работой — pull.', 'pull — забрать']],
        notes: 'Железное правило: «сначала pull, потом push». На уроке Git #3 увидим, что бывает, если его нарушить.' },
      { self: 'На GitHub прямо на сайте поправили README.md. Узнайте, что нового, заберите коммит и посмотрите подписи в истории. Подумайте: какой коммит окажется сверху?',
        type: 'try', tag: 'заполните пропуски', section: 'Забрать', title: 'Правка <em>с GitHub</em>', lead: 'Что вписать вместо ___ и что окажется сверху в истории?', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '# на GitHub поправили README.md\n$ git log --format=%s\nОписание проекта\nСайт кофейни',
        task: 'Узнайте, что нового на GitHub, посмотрите состояние ветки, заберите новый коммит и посмотрите подписи в истории.',
        how: '$ git ___\n$ git status -sb\n$ git ___\n$ git log --format=%s', answer: '$ git fetch\n$ git status -sb\n$ git pull\n$ git log --format=%s',
        expect: ['## main...origin/main [behind 1]', 'Update README.md', 'Описание проекта', 'Сайт кофейни'],
        lines: [['git fetch', 'узнали, что на GitHub есть новый коммит.'], ['[behind 1]', 'вы отстали на один коммит — пора pull.'], ['git pull', 'коммит «Update README.md» теперь и у вас — он сверху.']],
        notes: 'Спросите: «а если сразу git pull, без fetch?» — тоже сработает: pull сам узнаёт и забирает. fetch нужен, чтобы сначала посмотреть.' },
      { self: 'Проверьте себя: утро, вчера напарник отправил правки. Что сделать перед работой?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Забрать', title: 'Что <em>сделать</em>?', lead: 'Утро. Вчера напарник отправил правки на GitHub.', minutes: 1, lang: 'sh', file: 'Terminal',
        code: '$ git fetch\n$ git status -sb\n## main...origin/main [behind 2]', question: 'Что сделать перед работой?', choices: ['git pull', 'git push', 'git clone заново', 'Ничего'], correct: 0,
        explain: '`behind 2` — на GitHub два новых коммита. `git pull` — забрать их и работать с актуальной версией.', notes: 'Голосование с устройств.' },

      // ── тема 3: проект на другой компьютер
      { self: 'Новая команда: `git clone`. Подумайте, что она сделает, и только потом откройте карточки.',
        type: 'guess', demo: 'clone', tag: 'как думаете', section: 'Скачать', title: 'Проект <em>на новом ноутбуке</em>', lead: 'Сначала ваш вариант — потом откроем ответ.', minutes: 2,
        notes: 'Главная карточка — not a git repository: забыли cd в новую папку.' },
      { self: '`git clone адрес` — скачать репозиторий с GitHub целиком: все файлы и всю историю. Так проект попадает на новый компьютер или к напарнику.\n\nКлон — это новая папка. Имя в конце команды — как её назвать; без него папка называется как репозиторий. Терминал остаётся снаружи, поэтому дальше `cd` в новую папку.\n\n`origin` в клоне уже настроен: `push` и `pull` работают сразу.',
        focus: [[1, 3], [4, 8], [9, 10]], id: 'clone', type: 'theory', tag: 'тема 3 из 4', section: 'Скачать', title: 'clone — <em>проект целиком</em>', lead: 'Новый ноутбук или напарник: скачиваем репозиторий со всей историей.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '$ cd ..                    # выйти из папки проекта\n$ git clone \\\n    https://github.com/aigul/coffee-site.git coffee-copy\n$ cd coffee-copy           # клон — новая папка\n$ git log --format=%s\nUpdate README.md\nОписание проекта\nСайт кофейни\n$ git remote\norigin',
        items: [['Куда', 'Клон — новая папка. Имя в конце команды — как её назвать.', 'clone — клонировать'], ['cd', 'Терминал остаётся снаружи: сначала `cd` в новую папку.', 'working copy — рабочая копия'], ['origin готов', '`push` и `pull` в клоне работают сразу.', 'origin — главный удалённый']],
        notes: 'Так напарник заберёт проект на уроке Git #3. Частая ошибка: забыли cd — Git пишет «not a git repository».' },
      { self: 'Посмотрите весь путь по шагам: свой компьютер, GitHub и второй компьютер. Нажимайте «Следующий шаг» и до нажатия угадывайте: где после команды окажутся коммиты?',
        type: 'remote', tag: 'по шагам', section: 'Скачать', title: 'Компьютер <em>↔ GitHub</em>', lead: 'Где лежат коммиты после каждой команды.', minutes: 4, steps: 7,
        notes: 'Перед шагом 5 спросите: «у кого сейчас новее — у вас или на GitHub?». Шаг 7 — тот же clone, которым напарник заберёт проект на уроке Git #3.' },
      { self: 'Терминал открыт в папке joint. Скачайте проект в соседнюю папку coffee-copy, зайдите в неё и проверьте связи. Сверьте ответ с «Проверкой».',
        type: 'try', tag: 'заполните пропуски', section: 'Скачать', title: 'Своя <em>копия</em>', lead: 'Какие команды вместо ___? Сначала вслух.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '$ pwd\n/Users/aigul/joint',
        task: 'Выйдите на папку выше, скачайте репозиторий в папку coffee-copy, зайдите в неё и посмотрите, какие связи настроены.',
        how: '$ cd ___\n$ git ___ \\\n    https://github.com/aigul/coffee-site.git coffee-copy\n$ cd ___\n$ git remote', answer: '$ cd ..\n$ git clone \\\n    https://github.com/aigul/coffee-site.git coffee-copy\n$ cd coffee-copy\n$ git remote',
        expect: ['origin'],
        lines: [['cd ..', 'выйти из joint: клон не кладут внутрь другого репозитория.'], ['git clone … coffee-copy', 'новая папка coffee-copy со всей историей.'], ['git remote → origin', 'связь с GitHub в клоне настроена сама.']],
        notes: 'Доп. вопрос: «почему сначала cd ..?» — репозиторий внутри репозитория запутает Git.' },
      { self: 'Проверьте себя: проект скачали и сразу смотрят историю, а Git пишет ошибку. В чём причина?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Скачать', title: 'Где <em>ошибка</em>?', lead: 'Скачали проект и сразу смотрят историю.', minutes: 1, lang: 'sh', file: 'Terminal',
        code: '$ git clone https://github.com/aigul/coffee-site.git\n$ git log --format=%s\nfatal: not a git repository', question: 'Почему Git не видит историю?', choices: ['Терминал не в папке клона: нужен cd coffee-site', 'clone не скачал историю', 'Нет интернета', 'Нужно сначала git init'], correct: 0,
        explain: '`clone` создал новую папку coffee-site, а терминал остался там, где был. `cd coffee-site` — и история на месте.', notes: 'Голосование с устройств.' },

      // ── тема 4: сайт по ссылке
      { self: 'GitHub умеет показывать репозиторий как сайт. Подумайте, по какому адресу он откроется и что для этого нужно, потом откройте карточки.',
        type: 'guess', demo: 'pages', tag: 'как думаете', section: 'Pages', title: 'Где <em>будет сайт</em>?', lead: 'Сначала ваш вариант — потом откроем ответ.', minutes: 2,
        notes: 'Главная карточка — без index.html: на сайте README или 404.' },
      { self: 'GitHub Pages — бесплатная публикация сайта из репозитория. На GitHub: Settings → Pages → Source: Deploy from a branch → ветка main, папка / (root) → Save. Через минуту-две сайт открывается по адресу логин.github.io/имя-репозитория/.\n\nГлавная страница — index.html в корне. Регистр в именах теперь важен: Logo.svg и logo.svg — разные файлы.\n\nКаждый push обновляет сайт сам.\n\nREADME.md — описание проекта: GitHub показывает его на странице репозитория. Туда пишут, что за проект, и ссылку на сайт.',
        focus: [[1, 5], [7, 9]], id: 'pages', type: 'theory', tag: 'тема 4 из 4', section: 'Pages', title: 'Pages и README — <em>сайт по ссылке</em>', lead: 'Репозиторий превращается в сайт за пару кликов.', minutes: 3, lang: 'sh', file: 'Settings → Pages',
        code: '# Settings → Pages\nSource:  Deploy from a branch\nBranch:  main   / (root)   [Save]\n\n→ https://aigul.github.io/coffee-site/\n\n# README.md — визитка проекта\n# Кофейня Утро\nСайт: https://aigul.github.io/coffee-site/',
        items: [['Ветка и папка', 'Pages берёт файлы из main, из корня. Главная — index.html.', 'GitHub Pages — публикация сайта'], ['Адрес', 'логин.github.io/репозиторий/. Регистр в именах файлов важен.', 'URL — адрес'], ['README', 'Первое, что видят на странице репозитория: что за проект и ссылка.', 'README — описание проекта']],
        notes: 'Пока Pages собирает сайт — вкладка Actions: жёлтый кружок → зелёная галочка. Откройте ссылку с телефона — это «вау»-момент урока.' },
      { self: 'Pages уже включён. Допишите в README.md ссылку на сайт, сохраните это в истории и отправьте на GitHub. Подумайте: что вписать вместо ___ в адресе?',
        type: 'try', tag: 'заполните пропуски', section: 'Pages', title: 'Ссылка <em>в README</em>', lead: 'Что вписать вместо ___? Сначала вслух.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Дано',
        code: '# логин GitHub: aigul\n# репозиторий: coffee-site\n# Pages включён: main / (root)',
        task: 'Допишите в README.md строку со ссылкой на сайт, сделайте коммит «Ссылка на сайт» и отправьте его на GitHub.',
        how: '# README.md — новая строка:\nСайт: https://___.github.io/___/\n$ git add README.md\n$ git commit -m "Ссылка на сайт"\n$ git ___', answer: '# README.md — новая строка:\nСайт: https://aigul.github.io/coffee-site/\n$ git add README.md\n$ git commit -m "Ссылка на сайт"\n$ git push',
        expect: ['на странице репозитория — README со ссылкой', 'ссылка открывает сайт кофейни'],
        lines: [['aigul.github.io/coffee-site/', 'логин, потом .github.io, потом имя репозитория.'], ['git add · git commit', 'правка README — в истории.'], ['git push', 'коммит на GitHub — README обновился.']],
        notes: 'Частая ошибка в адресе: github.com/aigul/coffee-site — это страница репозитория, а не сайт.' },
      { self: 'Проверьте себя: у себя логотип виден, а на сайте GitHub Pages вместо него битая картинка. Почему?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Pages', title: 'Картинки <em>нет</em>', lead: 'У себя логотип виден, а на Pages — нет.', minutes: 1, lang: 'html', file: 'index.html',
        code: '<img src="img/Logo.svg" alt="Логотип">\n<!-- файл в папке: img/logo.svg -->', question: 'Почему на Pages картинки нет?', choices: ['Имя отличается регистром: Logo и logo', 'Pages не показывает SVG', 'Нужно подождать сутки', 'Картинки нельзя класть в репозиторий'], correct: 0,
        explain: 'На вашем компьютере регистр мог не мешать, а на Pages Logo.svg и logo.svg — разные файлы. Имя в коде — точно как у файла (урок HTML #4).', notes: 'Голосование с устройств. Хороший повод повторить пути из HTML #4.' },

      { self: 'Пять типичных ошибок при отправке и публикации. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.',
        type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему не <em>отправляется</em>?', lead: 'Сначала причина — словами. Потом исправление.', minutes: 3, notes: 'Читайте ошибку вслух: в ней почти всегда написано, что делать. Требуйте называть причину словами.' },

      { self: 'В классе команды пишет преподаватель на экране, а группа подсказывает. Сделайте их сами.\n\nСкачайте ZIP, распакуйте и откройте папку joint в VS Code. Войдите в GitHub: Accounts → Sign in with GitHub. Терминал: Terminal → New Terminal. Шаги — в TASK.md: у каждого «Что», «Зачем», «Как» (вместо ___ своё) и «Проверьте».\n\nВместо <логин> пишите свой логин GitHub. После каждой команды сверяйте ответ терминала с «Проверьте».',
        type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Сайт кофейни <em>в интернете</em>', lead: 'Пишет преподаватель, вы подсказываете: какая команда и что ответит Git.', minutes: 30,
        notes: 'Пишете вы, группа смотрит и повторяет у себя. Перед каждой командой: «что пишем?» и «что ответит Git?» Закладывайте время на вход в GitHub. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока (5 минут). Дальше — самостоятельная до конца урока. Домашка: сайт барбершопа на GitHub Pages, ссылку прислать в ответе на платформе.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте — она есть в архиве.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Самостоятельная: отправьте визитку на GitHub, скачайте её в соседнюю папку как будто на второй компьютер, поправьте там и заберите правку обратно. Шаги — в TASK.md папки solo.\n\nПеред каждой командой спросите себя: в какой я папке? (`pwd`). После каждой команды сверяйте ответ терминала с «Проверьте».',
        type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Второй <em>компьютер</em>', lead: 'push, clone в соседнюю папку, правка там и pull обратно.', minutes: 12, notes: 'После теста — до конца урока. Подсказка: «в какой вы папке? pwd». Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Первый push отклонён', problem: 'Хотели отправить проект в новый репозиторий, а GitHub отвечает «rejected (fetch first)».', ask: 'Что уже было в репозитории на GitHub?', task: 'Отправить проект в новый репозиторий на GitHub.', got: '! [rejected] (fetch first).', lang: 'sh', file: 'Terminal', bad: '# на GitHub создали с галочкой README\n$ git push -u origin main\n! [rejected] (fetch first)', good: '# создать репозиторий ПУСТЫМ\n$ git push -u origin main', why: 'На GitHub уже был свой коммит — истории разные. Пустой репозиторий принимает вашу историю без споров.' },
      { title: 'Пароль не подходит', problem: 'Вводим верный пароль в терминале, а GitHub пишет «Authentication failed».', ask: 'Как на самом деле входят в GitHub из терминала?', task: 'Войти в GitHub из терминала.', got: 'Authentication failed, хотя пароль верный.', lang: 'sh', file: 'Terminal', bad: 'Username: aigul\nPassword: ********\nfatal: Authentication failed', good: '# VS Code → Accounts →\n# Sign in with GitHub\n$ git push', why: 'GitHub не принимает пароль аккаунта в терминале. Вход через браузер (VS Code, GitHub Desktop) или личный токен.' },
      { title: 'Репозиторий не найден', problem: 'Хотели отправить проект, а Git пишет «repository not found».', ask: 'Где искать ошибку?', task: 'Отправить проект на GitHub.', got: 'fatal: repository not found.', lang: 'sh', file: 'Terminal', bad: '$ git push -u origin main\nfatal: repository not found', good: '$ git remote -v\n$ git remote set-url origin \\\n    https://github.com/aigul/coffee-site.git', why: 'Адрес remote с ошибкой в логине или имени (часто — скопировали <логин> с угловыми скобками). remote -v покажет его, set-url исправит.' },
      { title: 'push отклонён', problem: 'Хотели отправить свои коммиты, а GitHub отвечает «rejected (non-fast-forward)».', ask: 'Что нужно сделать перед push?', task: 'Отправить свои новые коммиты.', got: '! [rejected] (non-fast-forward).', lang: 'sh', file: 'Terminal', bad: '$ git push\n! [rejected] main -> main (non-fast-forward)', good: '$ git pull\n$ git push', why: 'На GitHub есть коммиты, которых нет у вас. Сначала забрать, потом отправлять.' },
      { title: 'На сайте README', problem: 'Хотели главную страницу сайта на GitHub Pages, а там текст README.', ask: 'Как должен называться файл главной?', task: 'На GitHub Pages — главная страница сайта.', got: 'Вместо сайта — текст README.', lang: 'sh', file: 'Settings → Pages', bad: 'coffee-site/\n  site.html\n  style.css\n# на сайте — текст README', good: 'coffee-site/\n  index.html\n  style.css', why: 'Pages открывает index.html. Нет его — показывает README. Главная — всегда index.html.' },
    ],

    practice: {
      joint: {
        title: 'Сайт кофейни в интернете', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Шаги — в <b>TASK.md</b>. Вместо &lt;логин&gt; — ваш логин GitHub.',
        tasks: [
          ['История', 'init · add · commit', 'урок Git #1'],
          ['README', '# Кофейня Утро', 'НОВОЕ: описание'],
          ['GitHub', 'remote add origin', 'НОВОЕ: remote'],
          ['Отправить', 'push -u origin main', 'НОВОЕ: push'],
          ['Pages', 'Settings → Pages', 'НОВОЕ: сайт'],
          ['Правка с GitHub', 'git pull', 'НОВОЕ: pull'],
        ],
      },
      solo: {
        title: 'Второй компьютер', files: 'TASK.md · index.html', flow: FLOW, tip: 'Шаги — в TASK.md. «Второй компьютер» — соседняя папка.',
        tasks: [
          ['На GitHub', 'push -u', 'как на уроке'],
          ['Клон', 'git clone … vizitka-copy', 'cd'],
          ['Правка там', 'commit · push', 'из копии'],
          ['Забрать', 'cd ../solo · pull', 'история'],
        ],
      },
    },

    glossary: [
      ['Удалённый репозиторий', 'remote', '«ремоут»', 'origin'],
      ['Главный удалённый', 'origin', '«ориджин»', 'git remote'],
      ['Отправить', 'push', '«пуш», «запушить»', 'git push'],
      ['Забрать', 'pull', '«пулл», «спулить»', 'git pull'],
      ['Клонировать', 'clone', '«клон»', 'git clone URL'],
      ['Проверить новое', 'fetch', '«фетч»', 'git fetch'],
      ['Отстаёт', 'behind', '«бихайнд»', '[behind 1]'],
      ['Опережает', 'ahead', '«эхед»', '[ahead 1]'],
      ['Описание проекта', 'README', '«ридми»', 'README.md'],
      ['Публикация сайта', 'GitHub Pages', '«пейджес»', 'логин.github.io'],
      ['Публичный', 'public', '«паблик»', 'видят все'],
      ['Токен доступа', 'access token', '«токен»', 'вместо пароля'],
      ['Отказ', 'rejected', '«реджектед»', 'сначала pull'],
      ['Отслеживаемая ветка', 'upstream', '«апстрим»', 'push -u'],
    ],

    summary: [
      ['GitHub', 'remote', ['Копия истории в облаке.', 'Репозиторий для команды и портфолио.', 'Git — программа, GitHub — сайт.']],
      ['Связать', 'remote add', ['Создать пустой репозиторий на GitHub.', '`git remote add origin URL`.', '`git remote -v` — проверить.']],
      ['Отправить', 'push', ['`git push -u origin main` — первый раз.', 'Дальше — `git push`.', '`[ahead 1]` — пора push.']],
      ['Забрать', 'pull · clone', ['`git pull` — новые коммиты с GitHub.', '`git clone URL` — проект целиком.', '`[behind 1]` — пора pull.']],
      ['Pages', 'публикация', ['Settings → Pages → main / root.', 'Адрес: логин.github.io/репозиторий/.', 'Главная — index.html.']],
      ['Правило', 'workflow', ['Перед работой — pull.', 'После коммита — push.', 'Ошибку читаем: там написано, что делать.']],
    ],
    exceptions: [
      'Репозиторий для существующей истории создаём пустым, без README.',
      'Пароль аккаунта в терминале не работает — вход через браузер или токен.',
      'origin — только имя; адрес смотрим `git remote -v`.',
      '«rejected (fetch first)» — на GitHub новее: сначала pull.',
      'clone создаёт новую папку — не забудьте cd в неё.',
      'Pages ищет index.html в корне.',
      'На Pages регистр в именах файлов важен.',
      'Сайт обновляется через минуту после push, не сразу.',
      'Публичный репозиторий видят все — никаких паролей в файлах.',
      '`-u` нужен один раз: дальше просто push и pull.',
    ],
  };
})();
