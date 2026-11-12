/* Git #2. GitHub и Pages — remote, push, pull, clone, README, публикация сайта. */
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
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>, войти в GitHub', 'Терминал: <b>Terminal → New Terminal</b> (Ctrl+`)', 'Команда → <b>Enter</b> → сверить вывод по «Проверьте:» в TASK.md'];

  window.LESSON = {
    track: 'git', n: 2, title: 'GitHub и Pages',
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
4. После каждой команды сверяйте вывод по «Проверьте:».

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
      sub: 'Отправляем историю проекта на GitHub, чтобы она не потерялась и была доступна команде, и публикуем сайт на GitHub Pages — бесплатно, за пару минут.',
      pills: ['GitHub', 'remote', 'origin', 'push', 'pull', 'clone', 'README', 'GitHub Pages'],
      caption: 'github.com',
      html: '<div class="gz-cover"><code><b>$</b> git push -u origin main</code><code class="out">→ github.com/aigul/coffee-site</code><code class="out">→ aigul.github.io/coffee-site/</code></div>',
    },
    end: {
      h1: 'push — туда.<br><em>pull — оттуда.</em>',
      p: 'origin — короткое имя репозитория на GitHub. push отправляет коммиты, pull забирает чужие, clone скачивает проект целиком. GitHub Pages превращает репозиторий в сайт по ссылке.',
      tags: ['git remote add origin …', 'git push -u origin main', 'git pull', 'git clone …', 'Settings → Pages'],
      next: 'Git: работа в команде — ветки, слияние, конфликты и Pull Request.',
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
      main: {
        prompt: 'какая команда?', cols: 4,
        items: [['на GitHub ↑', 'git push', 'element'], ['с GitHub ↓', 'git pull', 'element'], ['скачать проект', 'git clone', 'element'], ['куда шлём?', 'git remote', 'element'],
          ['[behind 1]', 'отстаёте — pull', 'error'], ['[ahead 1]', 'не отправили — push', 'number'], ['README.md', 'описание проекта', 'string'], ['Pages', 'сайт по ссылке', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок с «вау»-моментом: в конце у каждого сайт по ссылке. Нужны аккаунты GitHub — попросите завести ДО урока. План: 5 — разминка, 30 — теория с демо, 40 — вместе (с регистрацией и входом), 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок Git #1</em>', lead: 'Изменили style.css.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git status --short\n M style.css\n$ git commit -m "Цвет кнопок"', question: 'Что сохранит commit?', choices: ['Ничего — style.css не добавлен в индекс', 'style.css', 'Все файлы', 'Только сообщение'], correct: 0,
        explain: 'Коммит берёт индекс: сначала git add. Сегодня история «переезжает» на GitHub.', notes: '' },
      { type: 'theory', tag: 'github', section: 'GitHub', title: 'GitHub — <em>дом для репозиториев</em>', lead: 'Копия истории в облаке, доступная команде.', minutes: 4, lang: 'html', file: 'github.com',
        code: 'github.com/aigul/coffee-site\n\n  index.html   style.css   README.md\n  3 commits · main\n\n  # Кофейня Утро\n  Свежий кофе каждый день',
        items: [['Облако', 'Компьютер сломался — история цела на GitHub.', 'GitHub — хостинг репозиториев'], ['Команда', 'Все берут проект с GitHub и отправляют туда свои коммиты.', 'remote — удалённый репозиторий'], ['Портфолио', 'Работодатели смотрят GitHub кандидата. README — визитка проекта.', 'README — описание проекта']],
        notes: 'Покажите свой GitHub или известный открытый проект: история коммитов, README.' },
      { type: 'remote', tag: 'компьютер и github', section: 'GitHub', title: 'Компьютер <em>↔ GitHub</em>', lead: 'Где лежат коммиты после каждой команды.', minutes: 8, steps: 7, notes: 'Перед шагом 5 спросите: «у кого сейчас новее — у вас или на GitHub?». Шаг 7 — тот же clone, которым напарник заберёт проект на уроке Git #3.' },
      { type: 'theory', tag: 'push', section: 'Отправить', title: 'remote и <em>push</em>', lead: 'Связать папку с GitHub и отправить историю.', minutes: 4, lang: 'html', file: 'Terminal',
        code: '# один раз: связать с пустым репозиторием\n$ git remote add origin \\\n    https://github.com/aigul/coffee-site.git\n$ git push -u origin main\n\n# дальше после каждого коммита\n$ git push',
        items: [['Пустой репозиторий', 'Создаём на GitHub без README, если история уже есть на компьютере.', 'new repository — новый репозиторий'], ['origin', 'Короткое имя адреса. `git remote -v` — посмотреть адрес.', 'origin — главный удалённый'], ['-u', 'Запоминает связь main ↔ origin/main. Потом хватит `git push`.', 'upstream — отслеживаемая ветка']],
        notes: 'Вход: VS Code → Accounts → Sign in with GitHub. Пароль от аккаунта в терминале не работает — GitHub его давно запретил; нужен вход через браузер или токен.' },
      { type: 'theory', tag: 'pull и clone', section: 'Забрать', title: 'pull и <em>clone</em>', lead: 'Забрать новые коммиты и скачать проект целиком.', minutes: 3, lang: 'html', file: 'Terminal',
        code: '$ git pull                 # забрать новое с GitHub\n\n$ git clone \\\n    https://github.com/aigul/coffee-site.git\n$ cd coffee-site           # клон — новая папка\n\n$ git status -sb\n## main...origin/main [behind 1]',
        items: [['pull', 'Забирает коммиты с GitHub и вливает в вашу ветку.', 'pull — забрать'], ['clone', 'Скачивает репозиторий в новую папку, origin уже настроен.', 'clone — клонировать'], ['behind · ahead', 'behind — на GitHub новее (нужен pull), ahead — у вас новее (нужен push).', 'tracking — отслеживание']],
        notes: 'Железное правило из плана месяца: «сначала pull, потом push». На уроке Git #3 увидим, что бывает, если нарушить.' },
      { type: 'theory', tag: 'pages', section: 'Pages', title: 'GitHub <em>Pages</em>', lead: 'Сайт из репозитория — за пару кликов.', minutes: 3, lang: 'html', file: 'Settings → Pages',
        code: 'Source:  Deploy from a branch\nBranch:  main   /(root)   [Save]\n\n→ https://aigul.github.io/coffee-site/\n\n# index.html — главная страница\n# каждый push обновляет сайт',
        items: [['Ветка и папка', 'Pages берёт файлы из main, из корня. Главная — index.html (урок HTML #2!).', 'GitHub Pages — публикация сайта'], ['Адрес', 'логин.github.io/имя-репозитория/. Регистр в именах файлов теперь важен.', 'URL — адрес'], ['Обновление', 'push → через минуту сайт обновился. Без загрузки файлов вручную.', 'deploy — публикация']],
        notes: 'Тут всплывают ошибки урока HTML #4: Latte.svg вместо latte.svg — на Pages картинка не загрузится. Хороший повод повторить пути.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Что <em>сделать</em>?', lead: 'Утро. Вчера напарник отправил правки на GitHub.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git fetch\n$ git status -sb\n## main...origin/main [behind 2]', question: 'Что сделать перед работой?', choices: ['git pull', 'git push', 'git clone заново', 'Ничего'], correct: 0,
        explain: 'behind 2 — на GitHub два новых коммита. pull — забрать их и работать с актуальной версией.', notes: '' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Создали на GitHub репозиторий с README и пытаются отправить свою историю.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git push -u origin main\n! [rejected]  main -> main (fetch first)\nUpdates were rejected because the remote\ncontains work that you do not have locally.', question: 'Почему отказ?', choices: ['На GitHub уже есть коммит с README, которого нет у вас', 'Неверный пароль', 'Нет интернета', 'Нельзя пушить в main'], correct: 0,
        explain: 'На GitHub своя история (README), у вас — своя. Проще: создавать репозиторий пустым. Или сначала git pull.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какая <em>команда</em>?', lead: 'Верхний ряд — что нужно сделать. Нижний — что значит.', minutes: 3, notes: '' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему не <em>отправляется</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Читайте ошибку вслух: в ней почти всегда написано, что делать.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>сайт в интернете</em>', lead: 'История → GitHub → Pages → правка на GitHub → pull.', minutes: 40, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Закладывайте время на вход в GitHub.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>второй компьютер</em>', lead: 'push, clone в соседнюю папку, правка там и pull обратно.', minutes: 15, notes: 'Подсказка: «в какой вы папке? pwd».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают публикацию в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: сайт барбершопа на GitHub Pages. Ссылку прислать в ответе на платформе. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Первый push отклонён', problem: 'Хотели отправить проект в новый репозиторий, а GitHub отвечает «rejected (fetch first)».', ask: 'Что уже было в репозитории на GitHub?', task: 'Отправить проект в новый репозиторий на GitHub.', got: '! [rejected] (fetch first).', file: 'Terminal', bad: '# на GitHub создали с галочкой README\n$ git push -u origin main\n! [rejected] (fetch first)', good: '# создать репозиторий ПУСТЫМ\n$ git push -u origin main', why: 'На GitHub уже был свой коммит — истории разные. Пустой репозиторий принимает вашу историю без споров.' },
      { title: 'Пароль не подходит', problem: 'Вводим верный пароль в терминале, а GitHub пишет «Authentication failed».', ask: 'Как на самом деле входят в GitHub из терминала?', task: 'Войти в GitHub из терминала.', got: 'Authentication failed, хотя пароль верный.', file: 'Terminal', bad: 'Username: aigul\nPassword: ********\nfatal: Authentication failed', good: '# VS Code → Accounts →\n# Sign in with GitHub\n$ git push', why: 'GitHub не принимает пароль аккаунта в терминале. Вход через браузер (VS Code, GitHub Desktop) или личный токен.' },
      { title: 'Репозиторий не найден', problem: 'Хотели отправить проект, а Git пишет «repository not found».', ask: 'Где искать ошибку?', task: 'Отправить проект на GitHub.', got: 'fatal: repository not found.', file: 'Terminal', bad: '$ git push -u origin main\nfatal: repository not found', good: '$ git remote -v\n$ git remote set-url origin https://github.com/aigul/coffee-site.git', why: 'Адрес remote с ошибкой в логине или имени. remote -v покажет его, set-url исправит.' },
      { title: 'push отклонён', problem: 'Хотели отправить свои коммиты, а GitHub отвечает «rejected (non-fast-forward)».', ask: 'Что нужно сделать перед push?', task: 'Отправить свои новые коммиты.', got: '! [rejected] (non-fast-forward).', file: 'Terminal', bad: '$ git push\n! [rejected] main -> main (non-fast-forward)', good: '$ git pull\n$ git push', why: 'На GitHub есть коммиты, которых нет у вас. Сначала забрать, потом отправлять.' },
      { title: 'На сайте README', problem: 'Хотели главную страницу сайта на GitHub Pages, а там текст README.', ask: 'Как должен называться файл главной?', task: 'На GitHub Pages — главная страница сайта.', got: 'Вместо сайта — текст README.', file: 'Settings → Pages', bad: 'coffee-site/\n  site.html\n  style.css\n# на сайте — текст README', good: 'coffee-site/\n  index.html\n  style.css', why: 'Pages открывает index.html. Нет его — показывает README. Главная — всегда index.html.' },
      { title: 'На сайте нет картинки', problem: 'У себя логотип виден, а на сайте GitHub Pages — битая картинка.', ask: 'Сравните имя в коде и имя файла.', task: 'Логотип на сайте GitHub Pages.', got: 'У себя логотип виден, на сайте — битая картинка.', file: 'index.html', bad: '<img src="img/Logo.svg">\n<!-- файл: img/logo.svg -->', good: '<img src="img/logo.svg">', why: 'На вашем компьютере регистр мог не мешать, на GitHub Pages — мешает. Имена — точно как у файлов (урок HTML #4).' },
    ],

    practice: {
      joint: {
        title: 'Сайт кофейни в интернете', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Шаги — в <b>TASK.md</b>. Вместо &lt;логин&gt; — ваш логин GitHub.',
        tasks: [
          ['История', 'init · add · commit', 'урок Git #1'],
          ['README', '# Кофейня Утро', 'НОВОЕ: описание'],
          ['GitHub', 'remote add origin', 'НОВОЕ: remote'],
          ['Отправить', 'push -u origin main', 'НОВОЕ: push'],
          ['Pages', 'Settings → Pages', 'НОВОЕ: сайт по ссылке'],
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
