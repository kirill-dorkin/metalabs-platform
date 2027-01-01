/* Git #2. GitHub и Pages — remote, push, pull, clone, README, публикация сайта. По эталону js/20–22 и git/01 (25.11).
   01.01.2027 вместо «Печатаем код» проект урока «Открытка по ссылке», домашнее по ступени 2 (docs/PRACTICE.md). */
(() => {
  // Свой вид «Компьютер ↔ GitHub»: коммиты на компьютере, на GitHub и на втором компьютере; терминал шага
  const C1 = 'Сайт кофейни', C2 = 'Описание проекта', C3 = 'Update README.md';
  const STEPS = [
    { me: [C1, C2], gh: null, two: null, cmd: ['git log --format=%s'], out: [C2, C1], say: 'История есть только у вас на компьютере. Сломается ноутбук, и она пропадёт вместе с ним.', term: 'local repository — локальный репозиторий' },
    { me: [C1, C2], gh: [], two: null, cmd: ['# github.com → New repository', 'git remote add origin https://github.com/aigul/coffee-site.git', 'git remote'], out: ['origin'], say: 'На GitHub создали пустой репозиторий и связали с ним папку. `origin` это короткое имя для длинного адреса.', term: 'remote — удалённый репозиторий' },
    { me: [C1, C2], gh: [C1, C2], two: null, flow: 'push', cmd: ['git push -u origin main', 'git status -sb'], out: ['## main...origin/main'], say: '`git push` отправил коммиты на GitHub. Теперь копия истории в облаке: `main` совпадает с `origin/main`.', term: 'push — отправить' },
    { me: [C1, C2], gh: [C1, C2], two: null, pages: true, cmd: ['# Settings → Pages → main / (root) → Save'], out: ['https://aigul.github.io/coffee-site/'], say: 'GitHub Pages показывает файлы репозитория как сайт. Бесплатно и по ссылке: её можно отправить друзьям.', term: 'GitHub Pages — публикация сайта' },
    { me: [C1, C2], gh: [C1, C2, C3], two: null, pages: true, cmd: ['# правка README на сайте GitHub', 'git fetch', 'git status -sb'], out: ['## main...origin/main [behind 1]'], say: 'Кто-то поправил README прямо на GitHub. Ваша копия отстала на один коммит: `behind 1`.', term: 'behind — отстаёт' },
    { me: [C1, C2, C3], gh: [C1, C2, C3], two: null, pages: true, flow: 'pull', cmd: ['git pull', 'git log --format=%s'], out: [C3, C2, C1], say: '`git pull` забрал новый коммит с GitHub. Правило команды: перед работой pull.', term: 'pull — забрать' },
    { me: [C1, C2, C3], gh: [C1, C2, C3], two: [C1, C2, C3], pages: true, flow: 'clone', cmd: ['git clone https://github.com/aigul/coffee-site.git', 'cd coffee-site', 'git log --format=%s'], out: [C3, C2, C1], say: '`git clone` скачал репозиторий целиком, со всей историей. Так проект попадает на новый компьютер или к напарнику.', term: 'clone — клонировать' },
  ];
  const FLOW = ['ZIP → папка в <b>VS Code</b>, вход в GitHub', 'Терминал: <b>Terminal → New Terminal</b>', 'Команда → <b>Enter</b> → сверить с «Проверьте:»'];


  window.LESSON = {
    track: 'git', n: 2, title: 'GitHub и Pages', standard: 2,
    methods: ['git remote', 'git push', 'git status -sb', 'git fetch', 'git pull', 'git clone', 'README', 'GitHub Pages'],
    materials: {
      joint: { title: 'Практика: сайт кофейни в интернете', files: ['TASK.md', 'index.html', 'style.css'] },
      solo: { title: 'Дополнительно: второй компьютер', files: ['TASK.md', 'index.html'] },
      homework: { title: 'Домашнее задание: сайт в интернете', files: ['TASK.md', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Сайт в интернете»

Публикуем сайт барбершопа: история на GitHub, сайт на GitHub Pages по ссылке, которую можно отправить друзьям. Цену меняем прямо на сайте GitHub и забираем правку к себе, скачиваем проект как на новый ноутбук и добавляем логотип.

Как делать:
1. Нужен аккаунт на github.com и вход в VS Code (Accounts → Sign in with GitHub).
2. Скачайте homework.zip и распакуйте. Если рядом уже есть папка homework от прошлого урока, переименуйте новую в git-02-homework. Откройте её в VS Code, терминал: Terminal → New Terminal (на Windows Git Bash).
3. Шаги в TASK.md. Вместо <логин> ваш логин GitHub.
4. «Как» есть только у новых команд: вместо ___ впишите своё. В остальных шагах команды пишете сами. После каждого шага сверяйте ответ терминала по «Проверьте:».

Что нужно сделать (7 шагов):
• первый коммит, в котором только файлы сайта;
• репозиторий на GitHub и отправка истории;
• сайт по ссылке через GitHub Pages;
• README со ссылкой на сайт;
• правка цены на GitHub, потом забрать её себе;
• скачать проект в новую папку и проверить, что в нём всё есть;
• логотип на сайте.

Бонус: получить отказ rejected и исправить его.

В конце TASK.md письменно ответьте на 3 вопроса. В ответе на платформе пришлите ссылку на сайт и ответы на 3 вопроса: скопируйте их из TASK.md.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Сайт<br><span>по ссылке</span>',
      sub: 'Отправляем историю проекта на GitHub, чтобы она не потерялась и была у всей команды, и публикуем сайт на GitHub Pages: бесплатно, за пару минут.',
      goals: [
        ['Отправить коммиты в репозиторий на GitHub', 'push', "`git push` отправляет коммиты с компьютера на GitHub"],
        ['Забрать новые коммиты с GitHub', 'pull', "`git pull` забирает с GitHub коммиты, которых у вас нет"],
        ['Скачать проект со всей историей на другой компьютер', 'clone', "`git clone` скачивает проект в новую папку со всей историей"],
        ['Опубликовать сайт по ссылке через GitHub Pages', 'pages', "Pages показывает index.html по адресу логин.github.io/репозиторий/"],
        ['Описать проект в файле README', 'readme', "README.md видно первым на странице репозитория"],
      ],
    },
    end: {
      next: 'Git: работа в команде. Ветки, слияние, конфликты и Pull Request.',
    },

    views: {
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
          ['$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git', 'имя для адреса', 'string', 'Что такое `origin`?', 'Короткое имя для длинного адреса репозитория на GitHub. Дальше пишут `origin`, а не адрес.'],
          ['$ git remote -v', 'адрес origin', 'element', 'Что покажет `git remote -v`?', 'Адрес за именем origin: куда `push` отправит коммиты и откуда `pull` их заберёт.'],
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
          ['$ git push\n! [rejected] (fetch first)', 'сначала pull', 'error', 'Почему GitHub отказал?', 'На GitHub есть коммиты, которых нет у вас. Сначала заберите их, потом отправляйте свои.'],
        ],
      },
      clone: {
        lang: 'sh', prompt: 'что будет?', cols: 2,
        items: [
          ['$ git clone \\\n    https://github.com/aigul/coffee-site.git', 'папка coffee-site', 'element', 'Что появится на компьютере?', 'Новая папка coffee-site: все файлы и вся история с GitHub.'],
          ['$ git clone …\n$ git status', 'not a git repository', 'error', 'Почему Git не видит репозиторий?', '`clone` создал новую папку, а терминал остался снаружи. Нужно `cd coffee-site`.'],
          ['$ cd coffee-site\n$ git remote', 'origin', 'string', 'Что ответит `git remote`?', '`origin` настроен сам: клон помнит, откуда его скачали.'],
          ['# GitHub → Code → Download ZIP', 'только файлы', 'boolean', 'Есть ли в архиве история?', 'Нет. В ZIP лежат файлы без папки .git: ни коммитов, ни связи с GitHub. Историю даёт `git clone`.'],
        ],
      },
      pages: {
        lang: 'sh', prompt: 'что откроется?', cols: 2,
        items: [
          ['логин: aigul\nрепозиторий: coffee-site', 'aigul.github.io/coffee-site/', 'string', 'Какой адрес у сайта на Pages?', 'логин.github.io/имя-репозитория/. Адрес github.com/… ведёт на страницу репозитория, а не на сайт.'],
          ['coffee-site/\n  site.html\n  style.css', 'текст README или 404', 'error', 'Что откроется по ссылке?', 'Pages ищет index.html. Его нет: показывает README или ошибку 404.'],
          ['# правка → commit → push', 'сайт обновится сам', 'boolean', 'Что будет с сайтом?', 'Через минуту-две Pages соберёт новую версию. Загружать файлы вручную не нужно.'],
          ['# репозиторий Private\n# Settings → Pages', 'нужен Public', 'element', 'Включится ли Pages?', 'На бесплатном аккаунте Pages работает только с публичным (Public) репозиторием.'],
        ],
      },
      readme: {
        lang: 'sh', prompt: 'что покажет GitHub?', cols: 2,
        items: [
          ['coffee-site/\n  README.md\n  index.html', 'под списком файлов', 'element', 'Где GitHub покажет README?', 'На главной странице репозитория, под списком файлов. Гость видит его первым.'],
          ['README.md:\n# Кофейня Утро', 'крупный заголовок', 'string', 'Что сделает `#` в начале строки?', 'Сделает строку заголовком, как `<h1>` в HTML. Сам знак `#` на странице не виден.'],
          ['README.md:\nСайт: https://aigul.github.io/coffee-site/', 'ссылка', 'boolean', 'Станет ли адрес ссылкой?', 'Да. Адрес, который начинается с https://, GitHub сам делает ссылкой.'],
          ['# поправили README\n$ git commit -m "Описание"\n# push не сделали', 'на GitHub старый', 'error', 'Увидят ли правку на GitHub?', 'Нет. Коммит лежит у вас, пока его не отправили `git push`.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): та же мысль, что «сохранения в игре» из Git #1, только сохранение в облаке
    scene: { main: { steps: [
      { art: 'cloud', alone: true, tag: 'Слот 3', places: ['дома', 'у друга'], label: 'Только дома', say: 'Сохранения игры лежат только на домашнем ноутбуке. У друга игру начинаете с нуля, а сломался ноутбук: прогресс пропал.' },
      { art: 'cloud', label: 'Облако', tag: 'Слот 3', places: ['дома', 'у друга'], flow: 'both', say: 'Игра отправляет сохранение в облако. У друга вошли в свой аккаунт и продолжили с того же уровня.' },
      { art: 'cloud', label: 'GitHub', tag: 'история', places: ['мой ноутбук', 'напарник'], flow: 'both', say: 'GitHub так же хранит историю проекта: `git push` отправляет коммиты в облако, `git pull` забирает их на другом компьютере.' },
    ], sum: 'GitHub хранит копию истории в облаке: push отправить, pull забрать.', term: 'remote — удалённый репозиторий' } },

    slides: [
      { self: 'Сегодня второй урок Git: история проекта переезжает на GitHub, а сайт получает ссылку. На обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.\n\nНужен аккаунт на github.com с подтверждённой почтой и вход в VS Code: Accounts (значок человечка слева внизу) → Sign in with GitHub.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Второй из четырёх уроков Git. Прочитайте вслух 5 пунктов «вы сможете». Проверьте ДО урока: у всех есть аккаунт GitHub и подтверждена почта, без этого push не пройдёт.' },

      { self: 'Разминка по уроку Git #1: коммит берёт только то, что лежит в индексе. Здесь `git add` забыли, поэтому Git ничего не сохранит и ответит «no changes added to commit».\n\nСегодня такие коммиты отправим на GitHub.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>коммит</em>', lead: 'Git #1: поменяли style.css.', minutes: 2, lang: 'sh', file: 'Terminal',
        code: '$ git status --short\n M style.css\n$ git commit -m "Цвет кнопок"', question: 'Что сохранит commit?', choices: ['Ничего: style.css не в индексе', 'Только style.css', 'Все файлы папки', 'Только подпись'], correct: 0,
        explain: 'Коммит берёт индекс: сначала `git add style.css`, потом `git commit`. Сегодня история «переезжает» на GitHub.', notes: 'Голосование с устройств. 30–70% верных: минута обсудить с соседом и переголосовать.' },
      { self: 'Вся история проекта живёт в скрытой папке `.git` на вашем компьютере. Сломался ноутбук: пропала и история, и сайт.\n\nСегодня положим копию истории на GitHub: тогда её можно забрать на любой компьютер.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Ноутбук <em>сломался</em>', lead: 'Вся история проекта была в папке .git.', minutes: 2, lang: 'sh', file: 'моя папка',
        code: 'coffee-site/\n  .git/         # вся история\n  index.html\n  style.css', question: 'Что останется от истории?', choices: ['Ничего: она была только на этом компьютере', 'Git восстановит её из интернета', 'Останется последний коммит', 'GitHub сохранил её сам'], correct: 0,
        explain: 'Git хранит историю только в папке `.git` на вашем компьютере. Нет компьютера, нет истории. Копию в облако отправляют сами: это и есть `git push`.', notes: 'Спросите, у кого пропадала работа вместе с телефоном или ноутбуком. К этому и ведём: нужна копия не на этом компьютере.' },

      { self: 'Git это программа на вашем компьютере. GitHub это сайт, который хранит копии репозиториев в интернете.\n\nGitHub работает как сохранения игры в облаке. Сохранение только на одном ноутбуке легко потерять. Облако хранит его отдельно: прошли уровень дома, продолжили у друга. GitHub так же хранит историю проекта.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'GitHub: <em>копия истории в облаке</em>',
        lead: 'Играли дома, продолжили у друга.', minutes: 2,
        notes: 'Без кода. На первом шаге спросите: «как продолжить игру у друга, если сохранение только дома?» На втором: «почему у друга игра продолжилась с того же места?» Сохранение лежало в облаке. На третьем: облако для коммитов это GitHub. Git это программа на компьютере, GitHub это сайт.' },

      // ── тема 1: связать и отправить
      { self: 'Это новые команды, их ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.',
        type: 'guess', demo: 'push', tag: 'как думаете', section: 'Отправить', title: 'Куда <em>уйдут коммиты</em>?', lead: 'Эти команды ещё не объясняли. Сначала ваш вариант, потом откроем ответ.', minutes: 2,
        notes: 'Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Потом откройте и прочитайте вслух строку «почему».' },
      { self: 'Сначала на github.com создаём новый репозиторий: Public (публичный, его видят все) и пустой, без галочки «Add a README». История у нас уже есть.\n\n`git remote add origin адрес` связывает папку с этим репозиторием. `origin` это короткое имя для длинного адреса. `git remote -v` показывает, какой адрес за ним стоит.\n\n`git push -u origin main` отправляет ветку main на GitHub. При первом push VS Code откроет браузер: войдите в GitHub, пароль в терминале не подойдёт. `-u` запоминает связь, дальше хватает `git push`.\n\n`git status -sb` коротко показывает ветку. `origin/main` это ветка main на GitHub. Строка `## main...origin/main` без пометок значит: у вас и на GitHub одно и то же.',
        focus: [[1, 2], [3, 7], [8, 12]], id: 'push', type: 'theory', tag: 'тема 1 из 5', section: 'Отправить', title: 'remote и push: <em>отправить историю</em>', lead: 'Связываем папку с репозиторием на GitHub и выкладываем коммиты.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '# github.com → New repository\n# имя coffee-site, Public, без README → Create\n$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git\n$ git remote -v\norigin  https://github.com/aigul/coffee-site.git (fetch)\norigin  https://github.com/aigul/coffee-site.git (push)\n$ git push -u origin main      # первый раз\n$ git status -sb\n## main...origin/main\n# дальше после каждого коммита\n$ git push',
        items: [['Пустой репозиторий', 'Без README, иначе на GitHub будет чужой коммит.', 'new repository — новый репозиторий'], ['origin', 'Короткое имя адреса. Адрес покажет `git remote -v`.', 'remote — удалённый репозиторий'], ['push -u', 'Отправить main и запомнить связь. Потом просто `git push`.', 'push — отправить']],
        notes: 'Вход: VS Code → Accounts → Sign in with GitHub. Пароль аккаунта в терминале не работает: GitHub его давно запретил. Покажите кнопку «Code» на GitHub: оттуда копируют адрес. На шаге 3 спросите: «что значит строка без ahead и behind?»' },
      { self: 'Подумайте, что вписать вместо каждого ___, и сверьте с «Проверкой». Настоящий push каждый сделает в практике урока: там у каждого будет свой репозиторий на GitHub.',
        type: 'try', tag: 'заполните пропуски', section: 'Отправить', title: 'Отправить <em>на GitHub</em>', lead: 'Какие команды вместо ___? Сначала вслух, потом решение.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '# на GitHub создан пустой coffee-site\n$ git log --format=%s\nОписание проекта\nСайт кофейни',
        task: 'Свяжите папку с репозиторием https://github.com/aigul/coffee-site.git под именем origin, отправьте ветку main и посмотрите состояние ветки.',
        how: '$ git remote ___ origin \\\n    https://github.com/aigul/coffee-site.git\n$ git ___ -u origin main\n$ git status ___', answer: '$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git\n$ git push -u origin main\n$ git status -sb',
        expect: ['## main...origin/main'],
        lines: [['git remote add origin …', 'связь с репозиторием на GitHub под именем origin.'], ['git push -u origin main', 'коммиты ушли на GitHub, связь запомнилась.'], ['## main...origin/main', 'без ahead и behind: у вас и на GitHub одно и то же.']],
        notes: 'Спросите 2–3 человек, что вписать. Доп. вопрос: «что будет, если завтра сделать ещё коммит и написать просто git push?» Отправится: -u уже запомнил связь.' },
      { optional: true, self: 'Проверьте себя: репозиторий на GitHub создали с галочкой README, а потом отправляют туда свою историю. Почему GitHub отказал?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Отправить', title: 'Что <em>не так</em>?', lead: 'Создали на GitHub репозиторий с README и отправляют свою историю.', minutes: 1, lang: 'sh', file: 'Terminal',
        code: '$ git push -u origin main\n! [rejected]  main -> main (fetch first)\nhint: Updates were rejected because the remote\nhint: contains work that you do not have locally.', question: 'Почему отказ?', choices: ['На GitHub уже есть коммит с README, которого нет у вас', 'Неверный пароль', 'Нет интернета', 'Нельзя отправлять в main'], correct: 0,
        explain: 'На GitHub своя история из одного коммита с README, у вас своя. Они не связаны, и Git их сам не соединит. Создавайте репозиторий пустым.', notes: 'Голосование с устройств. Если разброс, минута с соседом и переголосовать. Если спросят про git pull: для двух несвязанных историй он ответит «refusing to merge unrelated histories». Проще удалить такой репозиторий на GitHub и создать пустой.' },

      // ── тема 2: у кого новее и забрать
      { self: 'Новые команды: `git fetch` и `git pull`. Подумайте, что они делают, и только потом откройте карточки.',
        type: 'guess', demo: 'pull', tag: 'как думаете', section: 'Забрать', title: 'У кого <em>новее</em>?', lead: 'Сначала ваш вариант, потом откроем ответ.', minutes: 2,
        notes: 'Главная карточка: rejected. На GitHub чужие коммиты, сначала pull.' },
      { self: 'Кто-то отправил коммит на GitHub или поправил файл прямо на сайте. У вас его пока нет.\n\n`git fetch` узнаёт, что нового на GitHub, и ваши файлы не трогает. После него `git status -sb` пишет `[behind 1]`: вы отстали на один коммит.\n\n`git pull` забирает новые коммиты в вашу ветку. После него история совпадает с GitHub. Подпись «Update README.md» GitHub ставит сам, когда файл правят прямо на сайте.\n\nБывает и наоборот, `[ahead 1]`: у вас есть коммит, которого нет на GitHub, пора `git push`. Если на GitHub есть коммит, которого нет у вас, `git push` получит отказ `rejected`. Правило команды: перед работой pull, после коммита push.',
        focus: [[1, 4], [5, 9]], id: 'pull', type: 'theory', tag: 'тема 2 из 5', section: 'Забрать', title: 'fetch и pull: <em>забрать новое</em>', lead: 'На GitHub появился новый коммит: узнаём и забираем.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '# на GitHub поправили README.md\n$ git fetch               # узнать, что нового\n$ git status -sb\n## main...origin/main [behind 1]\n$ git pull                 # забрать\n$ git log --format=%s\nUpdate README.md\nОписание проекта\nСайт кофейни',
        items: [['behind и ahead', 'behind: новее на GitHub. ahead: новее у вас.', 'tracking — отслеживание'], ['fetch', 'Только узнаёт, что нового на GitHub. Файлы не меняет.', 'fetch — получить сведения'], ['pull', 'Забирает новые коммиты в вашу ветку.', 'pull — забрать']],
        notes: 'Правило: «сначала pull, потом push». На уроке Git #3 увидим, что бывает, если его нарушить.' },
      { self: 'На GitHub прямо на сайте поправили README.md. Узнайте, что нового, заберите коммит и посмотрите подписи в истории. Подумайте: какой коммит окажется сверху?',
        type: 'try', tag: 'заполните пропуски', section: 'Забрать', title: 'Правка <em>с GitHub</em>', lead: 'Что вписать вместо ___ и что окажется сверху в истории?', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '# на GitHub поправили README.md\n$ git log --format=%s\nОписание проекта\nСайт кофейни',
        task: 'Узнайте, что нового на GitHub, посмотрите состояние ветки, заберите новый коммит и посмотрите подписи в истории.',
        how: '$ git ___\n$ git status -sb\n$ git ___\n$ git log --format=%s', answer: '$ git fetch\n$ git status -sb\n$ git pull\n$ git log --format=%s',
        expect: ['## main...origin/main [behind 1]', 'Update README.md', 'Описание проекта', 'Сайт кофейни'],
        lines: [['git fetch', 'узнали, что на GitHub есть новый коммит.'], ['[behind 1]', 'вы отстали на один коммит, пора pull.'], ['git pull', 'коммит «Update README.md» теперь и у вас, он сверху.']],
        notes: 'Спросите: «а если сразу git pull, без fetch?» Тоже сработает: pull сам узнаёт и забирает. fetch нужен, чтобы сначала посмотреть.' },
      { optional: true, self: 'Проверьте себя: утро, вчера напарник отправил правки. Что сделать перед работой?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Забрать', title: 'Что <em>сделать</em>?', lead: 'Утро. Вчера напарник отправил правки на GitHub.', minutes: 1, lang: 'sh', file: 'Terminal',
        code: '$ git fetch\n$ git status -sb\n## main...origin/main [behind 2]', question: 'Что сделать перед работой?', choices: ['git pull', 'git push', 'git clone заново', 'Ничего'], correct: 0,
        explain: '`behind 2`: на GitHub два новых коммита. `git pull` заберёт их, и вы будете работать с последней версией.', notes: 'Голосование с устройств.' },

      // ── тема 3: проект на другой компьютер
      { self: 'Новая команда: `git clone`. Подумайте, что она сделает, и только потом откройте карточки.',
        type: 'guess', demo: 'clone', tag: 'как думаете', section: 'Скачать', title: 'Проект <em>на новом ноутбуке</em>', lead: 'Сначала ваш вариант, потом откроем ответ.', minutes: 1,
        notes: 'Главные карточки: not a git repository (забыли cd в новую папку) и ZIP без истории.' },
      { self: '`git clone адрес` скачивает репозиторий с GitHub целиком: все файлы и всю историю. Так проект попадает на новый компьютер или к напарнику. Сначала `cd ..`: клон кладут рядом с папкой проекта, а не внутрь неё.\n\nКлон это новая папка. Слово в конце команды задаёт её имя, без него папка называется как репозиторий. Терминал остаётся снаружи, поэтому дальше `cd` в новую папку.\n\n`origin` в клоне уже настроен: `push` и `pull` работают сразу.\n\nКнопка Code → Download ZIP на GitHub даёт только файлы: без истории и без связи с GitHub.',
        focus: [[1, 4], [5, 9], [10, 11]], id: 'clone', type: 'theory', tag: 'тема 3 из 5', section: 'Скачать', title: 'clone: <em>проект целиком</em>', lead: 'Скачиваем репозиторий со всей историей.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: '$ cd ..                    # выйти из папки проекта\n$ git clone \\\n    https://github.com/aigul/coffee-site.git coffee-copy\nCloning into \'coffee-copy\'...\n$ cd coffee-copy           # клон это новая папка\n$ git log --format=%s\nUpdate README.md\nОписание проекта\nСайт кофейни\n$ git remote\norigin',
        items: [['Куда', 'Клон это новая папка, её имя в конце команды.', 'clone — клонировать'], ['cd', 'Терминал остался снаружи: сначала `cd` в новую папку.', 'working copy — рабочая копия'], ['origin готов', 'Клон помнит, откуда его скачали: `push` и `pull` работают сразу.', 'origin — главный удалённый']],
        notes: 'Так напарник заберёт проект на уроке Git #3. Частая ошибка: забыли cd, и Git пишет «not a git repository».' },
      { optional: true, self: 'Посмотрите весь путь по шагам: свой компьютер, GitHub и второй компьютер. Нажимайте «Следующий шаг» и до нажатия угадывайте: где после команды окажутся коммиты?',
        type: 'remote', tag: 'по шагам', section: 'Скачать', title: 'Компьютер <em>↔ GitHub</em>', lead: 'Где лежат коммиты после каждой команды.', minutes: 2, steps: 7,
        notes: 'Перед шагом 5 спросите: «у кого сейчас новее, у вас или на GitHub?». Шаг 7: тот же clone, которым напарник заберёт проект на уроке Git #3.' },
      { self: 'Терминал открыт в папке проекта coffee-site. Скачайте проект в соседнюю папку coffee-copy, зайдите в неё и проверьте связи. Сверьте ответ с «Проверкой».',
        type: 'try', tag: 'заполните пропуски', section: 'Скачать', title: 'Своя <em>копия</em>', lead: 'Какие команды вместо ___? Сначала вслух.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Сейчас в терминале',
        code: '$ pwd\n/Users/aigul/coffee-site',
        task: 'Выйдите на папку выше, скачайте репозиторий в папку coffee-copy, зайдите в неё и посмотрите, какие связи настроены.',
        how: '$ cd ___\n$ git ___ \\\n    https://github.com/aigul/coffee-site.git coffee-copy\n$ cd ___\n$ git remote', answer: '$ cd ..\n$ git clone \\\n    https://github.com/aigul/coffee-site.git coffee-copy\n$ cd coffee-copy\n$ git remote',
        expect: ['origin'],
        lines: [['cd ..', 'выйти из coffee-site: клон не кладут внутрь другого репозитория.'], ['git clone … coffee-copy', 'новая папка coffee-copy со всей историей.'], ['git remote → origin', 'связь с GitHub в клоне настроена сама.']],
        notes: 'Доп. вопрос: «почему сначала cd ..?» Репозиторий внутри репозитория запутает Git.' },
      { optional: true, self: 'Проверьте себя: проект скачали и сразу смотрят историю, а Git пишет ошибку. В чём причина?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Скачать', title: 'Где <em>ошибка</em>?', lead: 'Скачали проект и сразу смотрят историю.', minutes: 1, lang: 'sh', file: 'Terminal',
        code: '$ git clone https://github.com/aigul/coffee-site.git\n$ git log --format=%s\nfatal: not a git repository', question: 'Почему Git не видит историю?', choices: ['Терминал не в папке клона: нужен cd coffee-site', 'clone не скачал историю', 'Нет интернета', 'Нужно сначала git init'], correct: 0,
        explain: '`clone` создал новую папку coffee-site, а терминал остался там, где был. После `cd coffee-site` история на месте.', notes: 'Голосование с устройств.' },

      // ── тема 4: сайт по ссылке
      { self: 'GitHub умеет показывать репозиторий как сайт. Подумайте, по какому адресу он откроется и что для этого нужно, потом откройте карточки.',
        type: 'guess', demo: 'pages', tag: 'как думаете', section: 'Pages', title: 'Где <em>будет сайт</em>?', lead: 'Сначала ваш вариант, потом откроем ответ.', minutes: 1,
        notes: 'Главная карточка: без index.html на сайте README или 404.' },
      { self: 'GitHub Pages бесплатно публикует сайт из репозитория. На странице репозитория: Settings → Pages → Source: Deploy from a branch → ветка main, папка / (root) → Save. Через минуту-две вверху появится ссылка на сайт.\n\nАдрес собирается из логина и имени репозитория: логин.github.io/имя-репозитория/. Адрес github.com/логин/… ведёт на страницу репозитория, а не на сайт.\n\nГлавная страница это index.html в корне репозитория. На Pages большие и маленькие буквы в именах различаются: Logo.svg и logo.svg это разные файлы.\n\nКаждый push обновляет сайт сам, через минуту-две.',
        focus: [[1, 3], [5, 7], [9, 12]], id: 'pages', type: 'theory', tag: 'тема 4 из 5', section: 'Pages', title: 'Pages: <em>сайт по ссылке</em>', lead: 'Сайт из репозитория за пару кликов.', minutes: 3, lang: 'sh', file: 'Settings → Pages',
        code: '# github.com/aigul/coffee-site → Settings → Pages\nSource:  Deploy from a branch\nBranch:  main   / (root)   [Save]\n\n# через минуту-две\nYour site is live at\nhttps://aigul.github.io/coffee-site/\n\n# в корне репозитория\nindex.html        # главная страница\nstyle.css\nimg/logo.svg      # имя как в коде',
        items: [['Ветка и папка', 'Pages берёт файлы из ветки main, из корня репозитория.', 'GitHub Pages — публикация сайта'], ['Адрес', 'логин.github.io/имя-репозитория/. А github.com/… это страница репозитория.', 'URL — адрес страницы'], ['index.html', 'Главная страница. Большие и маленькие буквы в именах различаются.', 'регистр — большие и маленькие буквы']],
        notes: 'Пока Pages собирает сайт, на вкладке Actions жёлтый кружок, потом зелёная галочка. Откройте ссылку с телефона: это «вау»-момент урока.' },
      { self: 'Другой ученик, другой репозиторий. Подумайте, что выбрать в Settings → Pages и какой получится адрес сайта, потом сверьте с решением.',
        type: 'try', tag: 'заполните пропуски', section: 'Pages', title: 'Включить <em>Pages</em>', lead: 'Что вписать вместо ___? Сначала вслух.', minutes: 2, lang: 'sh', file: 'Settings → Pages', codeTitle: 'Дано',
        code: '# логин GitHub: bekzat\n# репозиторий: portfolio\n# в корне: index.html, style.css',
        task: 'Включите GitHub Pages для репозитория portfolio и запишите адрес, по которому откроется сайт.',
        how: '# Settings → Pages\nSource:  Deploy from a branch\nBranch:  ___   / (root)   [Save]\n\n# адрес сайта:\nhttps://___.github.io/___/', answer: '# Settings → Pages\nSource:  Deploy from a branch\nBranch:  main   / (root)   [Save]\n\n# адрес сайта:\nhttps://bekzat.github.io/portfolio/',
        expect: ['Your site is live at', 'https://bekzat.github.io/portfolio/'],
        lines: [['main / (root)', 'Pages берёт файлы из ветки main, из корня.'], ['bekzat.github.io', 'сначала логин, потом .github.io.'], ['/portfolio/', 'в конце имя репозитория.']],
        notes: 'Частая ошибка в адресе: github.com/bekzat/portfolio. Это страница репозитория, а не сайт.' },
      { optional: true, self: 'Проверьте себя: у себя логотип виден, а на сайте GitHub Pages вместо него битая картинка. Почему?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Pages', title: 'Картинки <em>нет</em>', lead: 'У себя логотип виден, а на Pages нет.', minutes: 1, lang: 'html', file: 'index.html',
        code: '<img src="img/Logo.svg" alt="Логотип">\n<!-- файл в папке: img/logo.svg -->', question: 'Почему на Pages картинки нет?', choices: ['Имя отличается регистром: Logo и logo', 'Pages не показывает SVG', 'Нужно подождать сутки', 'Картинки нельзя класть в репозиторий'], correct: 0,
        explain: 'На вашем компьютере большие и маленькие буквы могли не мешать, а на Pages Logo.svg и logo.svg это разные файлы. Имя в коде пишут точно как у файла (урок HTML #4).', notes: 'Голосование с устройств. Хороший повод повторить пути из HTML #4.' },

      // ── тема 5: описание проекта
      { self: 'README.md это особый файл: GitHub показывает его сам. Подумайте, где и как, потом откройте карточки.',
        type: 'guess', demo: 'readme', tag: 'как думаете', section: 'README', title: 'Что увидит <em>гость</em>?', lead: 'Сначала ваш вариант, потом откроем ответ.', minutes: 1,
        notes: 'Главная карточка: решётка. Свяжите с HTML: # это h1.' },
      { self: 'README.md это описание проекта. GitHub показывает его на странице репозитория под списком файлов: гость сразу видит, что за проект и где сайт.\n\nПишут его разметкой Markdown: это простые знаки в обычном тексте, из которых GitHub делает заголовки, списки и ссылки. Решётка `#` в начале строки делает заголовок, как `<h1>` в HTML, а `##` как `<h2>`. Обычная строка становится абзацем, а адрес с https:// GitHub сам делает ссылкой.\n\nЧто писать: название, одну фразу о проекте, ссылку на сайт и как открыть проект у себя.\n\nREADME это обычный файл проекта: его сохраняют через `git add` и `git commit` и отправляют через `git push`.',
        focus: [[1, 3], [5, 5], [7, 9]], id: 'readme', type: 'theory', tag: 'тема 5 из 5', section: 'README', title: 'README: <em>описание проекта</em>', lead: 'GitHub показывает его на странице репозитория.', minutes: 3, lang: 'html', file: 'README.md',
        code: '# Кофейня «Утро»\n\nСайт кофейни в Бишкеке: меню, цены и адрес.\n\nСайт: https://aigul.github.io/coffee-site/\n\n## Как открыть у себя\n- скачать проект через git clone\n- открыть index.html в браузере',
        items: [['Заголовок и абзац', '`#` делает заголовок, как `<h1>`. Обычная строка это абзац.', 'Markdown — разметка текста'], ['Ссылка на сайт', 'Адрес с https:// GitHub сам делает ссылкой.', 'link — ссылка'], ['Как открыть', '`##` подзаголовок, строки с `-` дают список, как `<ul>`.', 'README — описание проекта']],
        notes: 'Откройте на проекторе любой известный репозиторий на GitHub и покажите README под списком файлов. Спросите: «что гость поймёт из первых трёх строк?»' },
      { self: 'Pages уже включён. Допишите в README.md ссылку на сайт, сохраните это в истории и отправьте на GitHub. Подумайте: что вписать вместо ___ в адресе?',
        type: 'try', tag: 'заполните пропуски', section: 'README', title: 'Ссылка <em>в README</em>', lead: 'Что вписать вместо ___? Сначала вслух.', minutes: 2, lang: 'sh', file: 'Terminal', codeTitle: 'Дано',
        code: '# логин GitHub: aigul\n# репозиторий: coffee-site\n# Pages включён: main / (root)',
        task: 'Допишите в README.md строку со ссылкой на сайт, сделайте коммит «Ссылка на сайт» и отправьте его на GitHub.',
        how: '# README.md, новая строка:\nСайт: https://___.github.io/___/\n$ git add README.md\n$ git commit -m "Ссылка на сайт"\n$ git ___', answer: '# README.md, новая строка:\nСайт: https://aigul.github.io/coffee-site/\n$ git add README.md\n$ git commit -m "Ссылка на сайт"\n$ git push',
        expect: ['на странице репозитория README со ссылкой', 'ссылка открывает сайт кофейни'],
        lines: [['aigul.github.io/coffee-site/', 'логин, потом .github.io, потом имя репозитория.'], ['git add и git commit', 'правка README сохранена в истории.'], ['git push', 'коммит ушёл на GitHub, README на странице обновился.']],
        notes: 'Спросите: «что увидит гость, если забыть git push?» Старый README: коммит остался на компьютере.' },

      { self: 'Пять типичных ошибок при отправке и публикации. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.',
        type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему не <em>отправляется</em>?', lead: 'Сначала причина словами. Потом исправление.', minutes: 3, notes: 'Читайте ошибку вслух: в ней почти всегда написано, что делать. Требуйте называть причину словами.' },

      { type: 'type', project: 'Открытка по ссылке', tag: 'проект урока', section: 'Практика', title: 'Открытка <em>по ссылке</em>', lead: 'Печатаете команды и сразу видите ответ Git.', minutes: 12,
        self: 'Нажмите «Собрать проект»: команды печатают поверх бледного образца, после каждого шага видно, что ответил Git. Ответы записаны заранее, их дал настоящий Git.\n\nВ конце скачайте открытку и выполните команды у себя: на торте загорятся свечи, прилетят шары, а другу можно будет отправить ссылку.',
        notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Папка friend играет ноутбук друга: в настоящей жизни он на другом столе. На шаге «Зажигаем свечи» спросите: «друг уже видит свечи?» Нет: сначала push у нас, потом pull у него. Чтобы ссылка заработала, дома нужен свой репозиторий birthday на GitHub, порядок написан в конце проекта.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку joint в VS Code. Войдите в GitHub: Accounts → Sign in with GitHub. Терминал: Terminal → New Terminal. Шаги — в TASK.md: у каждого «Что», «Зачем», «Как» (вместо ___ своё) и «Проверьте».\n\nВместо <логин> пишите свой логин GitHub. После каждой команды сверяйте ответ терминала с «Проверьте».',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Сайт кофейни <em>в интернете</em>', lead: 'Решите до шага: какая команда и что ответит Git.', minutes: 23,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите команду на экране и спросите: «что пишем?» и «что ответит Git?» Закладывайте время на вход в GitHub. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Домашнее задание: сайт барбершопа на GitHub Pages, ссылку и ответы на 3 вопроса прислать в ответе на платформе.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: отправьте визитку на GitHub, скачайте её в соседнюю папку как будто на второй компьютер, поправьте там и заберите правку обратно. Шаги — в TASK.md папки solo.\n\nПеред каждой командой спросите себя: в какой я папке? (`pwd`). После каждой команды сверяйте ответ терминала с «Проверьте».',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Второй <em>компьютер</em>', lead: 'push, clone в соседнюю папку, правка там и pull обратно.', minutes: 12, notes: 'Для тех, кто сделал практику урока раньше. Подсказка: «в какой вы папке? pwd». Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Первый push отклонён', problem: 'Хотели отправить проект в новый репозиторий, а GitHub отвечает «rejected (fetch first)».', ask: 'Что уже было в репозитории на GitHub?', task: 'Отправить проект в новый репозиторий на GitHub.', got: '! [rejected] (fetch first).', lang: 'sh', file: 'Terminal', bad: '# на GitHub создали с галочкой README\n$ git push -u origin main\n! [rejected] (fetch first)', good: '# создать репозиторий ПУСТЫМ\n$ git push -u origin main', why: 'На GitHub уже был свой коммит, истории разные. Пустой репозиторий примет вашу историю целиком.' },
      { title: 'Пароль не подходит', problem: 'Вводим верный пароль в терминале, а GitHub пишет «Authentication failed».', ask: 'Как на самом деле входят в GitHub из терминала?', task: 'Войти в GitHub из терминала.', got: 'Authentication failed, хотя пароль верный.', lang: 'sh', file: 'Terminal', bad: 'Username: aigul\nPassword: ********\nfatal: Authentication failed', good: '# VS Code → Accounts →\n# Sign in with GitHub\n$ git push', why: 'GitHub не принимает пароль аккаунта в терминале. Вход через браузер (VS Code, GitHub Desktop) или личный токен.' },
      { title: 'Репозиторий не найден', problem: 'Хотели отправить проект, а Git пишет «repository not found».', ask: 'Где искать ошибку?', task: 'Отправить проект на GitHub.', got: 'fatal: repository not found.', lang: 'sh', file: 'Terminal', bad: '$ git push -u origin main\nfatal: repository not found', good: '$ git remote -v\n$ git remote set-url origin \\\n    https://github.com/aigul/coffee-site.git', why: 'Адрес remote с ошибкой в логине или имени (часто скопировали <логин> с угловыми скобками). remote -v покажет его, set-url исправит.' },
      { title: 'push отклонён', problem: 'Раньше push работал, а сегодня GitHub отвечает «rejected (fetch first)».', ask: 'Что нужно сделать перед push?', task: 'Отправить свои новые коммиты.', got: '! [rejected] (fetch first).', lang: 'sh', file: 'Terminal', bad: '$ git push\n! [rejected] main -> main (fetch first)', good: '$ git pull --no-rebase --no-edit\n$ git push', why: 'На GitHub есть коммиты, которых нет у вас. В скобках бывает и non-fast-forward: причина та же. Сначала забрать, потом отправлять. --no-rebase соединит обе истории, --no-edit возьмёт готовую подпись без редактора.' },
      { title: 'На сайте README', problem: 'Хотели главную страницу сайта на GitHub Pages, а там текст README.', ask: 'Как должен называться файл главной?', task: 'На GitHub Pages открывается главная страница сайта.', got: 'Вместо сайта текст README.', lang: 'sh', file: 'Settings → Pages', bad: 'coffee-site/\n  site.html\n  style.css\n# на сайте текст README', good: 'coffee-site/\n  index.html\n  style.css', why: 'Pages открывает index.html. Нет его: показывает README. Главная страница всегда index.html.' },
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
      ['Разметка текста', 'Markdown', '«маркдаун»', '# Заголовок'],
      ['Публичный', 'public', '«паблик»', 'видят все'],
      ['Токен доступа', 'access token', '«токен»', 'вместо пароля'],
      ['Отказ', 'rejected', '«реджектед»', 'сначала pull'],
      ['Отслеживаемая ветка', 'upstream', '«апстрим»', 'push -u'],
    ],

    summary: [
      ['Связать', 'remote add', ['Пустой репозиторий на GitHub, без README.', '`git remote add origin URL`.', '`git remote -v`: проверить адрес.']],
      ['Отправить', 'push', ['`git push -u origin main`: первый раз.', 'Дальше просто `git push`.', '`[ahead 1]`: пора push.']],
      ['Забрать', 'fetch · pull', ['`git fetch`: узнать, что нового.', '`[behind 1]`: пора `git pull`.', 'Перед работой pull, после коммита push.']],
      ['Клон', 'clone', ['`git clone URL`: проект со всей историей.', 'Клон это новая папка: `cd` в неё.', 'origin в клоне уже настроен.']],
      ['Pages', 'сайт', ['Settings → Pages → main / (root).', 'Адрес: логин.github.io/репозиторий/.', 'Главная страница: index.html.']],
      ['README', 'описание', ['README.md видно под списком файлов.', '`#` заголовок, `##` подзаголовок.', 'Название, о проекте, ссылка на сайт.']],
    ],
    exceptions: [
      'Репозиторий для существующей истории создаём пустым, без README.',
      'Пароль аккаунта в терминале не работает: вход через браузер или токен.',
      'origin это только имя; адрес показывает `git remote -v`.',
      '«rejected (fetch first)»: на GitHub есть коммиты, которых нет у вас.',
      'clone создаёт новую папку: не забудьте cd в неё.',
      'ZIP с GitHub даёт файлы без истории; историю даёт clone.',
      'Pages ищет index.html в корне.',
      'На Pages большие и маленькие буквы в именах файлов различаются.',
      'Сайт обновляется через минуту-две после push, не сразу.',
      'Публичный репозиторий видят все: никаких паролей в файлах.',
      '`-u` нужен один раз: дальше просто push и pull.',
    ],
  };
})();
