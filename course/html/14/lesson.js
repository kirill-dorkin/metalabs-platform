/* HTML&CSS #14. Git: локальный репозиторий — init, status, add, commit, log, diff, restore, .gitignore. */
(() => {
  // Свой вид «Три зоны Git»: рабочая папка → индекс → репозиторий; внизу — терминал шага
  // файл: [имя, состояние] — new (??), mod (M), add (A), ign (игнор), ok (без изменений)
  const STEPS = [
    { wd: [['index.html', 'new'], ['notes.txt', 'new'], ['style.css', 'new']], idx: [], commits: [], cmd: ['git init', 'git status --short'], out: ['?? index.html', '?? notes.txt', '?? style.css'], say: '`git init` — в папке появился скрытый .git: там будет вся история. Файлы пока «чужие»: `??`.', term: 'repository — репозиторий' },
    { wd: [['.gitignore', 'new'], ['index.html', 'new'], ['notes.txt', 'ign'], ['style.css', 'new']], idx: [], commits: [], cmd: ['echo notes.txt > .gitignore', 'git status --short'], out: ['?? .gitignore', '?? index.html', '?? style.css'], say: 'В `.gitignore` — что НЕ брать в историю: личные заметки, пароли, мусор. notes.txt пропал из статуса.', term: '.gitignore — список исключений' },
    { wd: [['notes.txt', 'ign']], idx: [['.gitignore', 'add'], ['index.html', 'add'], ['style.css', 'add']], commits: [], cmd: ['git add .', 'git status --short'], out: ['A  .gitignore', 'A  index.html', 'A  style.css'], say: '`git add .` — положить изменения в индекс: «вот это войдёт в следующий снимок».', term: 'staging area — индекс' },
    { wd: [['notes.txt', 'ign']], idx: [], commits: ['Первая версия сайта'], cmd: ['git commit -m "Первая версия сайта"', 'git log --format=%s'], out: ['Первая версия сайта'], say: '`git commit` — снимок всего индекса с сообщением. Индекс опустел, в истории — первая точка.', term: 'commit — коммит, снимок' },
    { wd: [['notes.txt', 'ign'], ['style.css', 'mod']], idx: [], commits: ['Первая версия сайта'], cmd: ['# правим цвет в style.css', 'git status --short', 'git diff --name-only'], out: [' M style.css', 'style.css'], say: 'Поменяли style.css — Git видит отличие от последнего коммита: `M`. `git diff` покажет, какие строки.', term: 'diff — разница' },
    { wd: [['notes.txt', 'ign']], idx: [], commits: ['Первая версия сайта', 'Новый цвет заголовка'], cmd: ['git add .', 'git commit -m "Новый цвет заголовка"', 'git log --format=%s'], out: ['Новый цвет заголовка', 'Первая версия сайта'], say: 'Снова add и commit — в истории две точки. В log новые сверху. К любой можно вернуться.', term: 'history — история' },
    { wd: [['notes.txt', 'ign']], idx: [], commits: ['Первая версия сайта', 'Новый цвет заголовка'], restore: true, cmd: ['# случайно стёрли h1 в index.html', 'git restore index.html', 'git status --short'], out: [], say: 'Испортили файл и не коммитили — `git restore` возвращает его из последнего коммита. Статус пустой: всё как в снимке.', term: 'restore — восстановить' },
  ];
  const STATE = { new: '??', mod: 'M', add: 'A', ign: 'игнор', ok: '' };
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Терминал: <b>Terminal → New Terminal</b> (Ctrl+`)', 'Команда → <b>Enter</b> → сверить вывод по «Проверьте:» в TASK.md'];

  window.LESSON = {
    track: 'html', n: 14, title: 'Git: локальный репозиторий',
    materials: {
      joint: { title: 'Вместе: история сайта кофейни', files: ['TASK.md', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: коммиты по одному', files: ['TASK.md', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: история своего сайта', files: ['TASK.md', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«История своего сайта»

Сайт барбершопа — сохраняем его историю в Git: репозиторий, .gitignore для черновиков, три коммита с понятными сообщениями и откат неудачной правки через git restore.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, терминал — Terminal → New Terminal.
3. Если Git на этом компьютере ещё не настроен — три команды git config из начала TASK.md.
4. Шаги — в TASK.md. Команду пишем в терминале, Enter, сверяем вывод по «Проверьте:».

Что нужно сделать (6 шагов):
• создать репозиторий;
• исключить папку drafts через .gitignore;
• первый коммит;
• коммит с новым абзацем;
• коммит с новым цветом;
• испортить файл и вернуть через restore.

В конце TASK.md письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Машина времени<br><span>для сайта</span>',
      sub: 'Git запоминает каждую версию проекта: можно посмотреть, что менялось, и вернуться назад. Сегодня — всё на своём компьютере, без интернета.',
      pills: ['git init', 'status', 'add', 'commit', 'log', 'diff', 'restore', '.gitignore'],
      caption: 'terminal',
      html: '<div class="gz-cover"><code><b>$</b> git add .</code><code><b>$</b> git commit -m "Первая версия"</code><code><b>$</b> git log --format=%s</code><code class="out">Новый цвет заголовка<br>Первая версия</code></div>',
    },
    end: {
      h1: 'Изменил — add.<br><em>Готово — commit.</em>',
      p: 'Рабочая папка → индекс (add) → репозиторий (commit). status показывает, что изменилось, log — историю, diff — разницу, restore возвращает файл из последнего коммита. В .gitignore — то, чему не место в истории.',
      tags: ['git init', 'git status --short', 'git add .', 'git commit -m "…"', 'git log'],
      next: 'Git: GitHub и Pages — отправляем историю в интернет и публикуем сайт по ссылке.',
    },

    views: {
      // Три колонки-зоны с файлами, цепочка коммитов и терминал шага
      zones(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const chip = ([name, state]) => '<span class="gz-file ' + state + '"><i>' + STATE[state] + '</i>' + h.esc(name) + '</span>';
        const zone = (title, en, files, empty) => '<div class="gz-zone"><b>' + title + '</b><em>' + en + '</em><div>' + (files.length ? files.map(chip).join('') : '<span class="gz-empty">' + empty + '</span>') + '</div></div>';
        const repo = '<div class="gz-zone repo"><b>репозиторий</b><em>.git · история</em><div class="gz-commits">' + (t.commits.length ? t.commits.slice().reverse().map((c, k) => '<span class="gz-commit' + (k === 0 ? ' head' : '') + '"><i></i>' + h.esc(c) + '</span>').join('') : '<span class="gz-empty">коммитов нет</span>') + '</div></div>';
        const term = t.cmd.map((c) => '<div class="gz-cmd">' + (c.startsWith('#') ? '<span class="cm">' + h.esc(c) + '</span>' : '<b>$</b> ' + h.esc(c)) + '</div>').join('') + (t.out.length ? t.out.map((o) => '<div class="gz-out">' + h.esc(o) + '</div>').join('') : '<div class="gz-out muted">(пусто — изменений нет)</div>');
        return '<div class="gz-wrap"><div class="gz-left"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="gz-term"><div class="gz-term-head">Terminal · шаг ' + (i + 1) + ' / ' + STEPS.length + '</div>' + term + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="gz-zones">' + zone('рабочая папка', 'working directory', t.wd, 'всё сохранено') + '<span class="gz-arrow">add →</span>' + zone('индекс', 'staging area', t.idx, 'пусто') + '<span class="gz-arrow">commit →</span>' + repo + (t.restore ? '<span class="gz-back">← restore: файл из последнего коммита</span>' : '') + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что это значит?', cols: 4,
        items: [['?? style.css', 'Git не следит', 'string'], ['A  index.html', 'в индексе', 'element'], [' M style.css', 'изменён', 'number'], ['(пусто)', 'всё в коммите', 'boolean'],
          ['git add .', 'всё в индекс', 'element'], ['git log', 'история', 'element'], ['git restore', 'вернуть файл', 'element'], ['commit -m "fix"', 'плохое сообщение', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Первый из трёх уроков Git. Сегодня только локально: никаких аккаунтов. Главное — три зоны и цикл add → commit. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Знакомая <em>ситуация</em>?', lead: 'Папка с проектом через месяц работы.', minutes: 2, lang: 'html', file: 'моя папка',
        code: 'сайт.html\nсайт_новый.html\nсайт_новый_2.html\nсайт_финал.html\nсайт_финал_точно.html\nсайт_финал_точно_2.html', question: 'Какой файл — актуальная версия?', choices: ['Непонятно — это и есть проблема', 'сайт_финал_точно_2.html', 'сайт.html', 'Самый большой по размеру'], correct: 0,
        explain: 'Копии файлов — не история. Git хранит все версии в одном месте, с датой, автором и описанием каждой.', notes: 'Спросите, у кого так было с курсовой или дипломом. Обычно смеются — и сразу понимают зачем.' },
      { type: 'theory', tag: 'зачем git', section: 'Git', title: 'Git — <em>история проекта</em>', lead: 'Система контроля версий: снимки проекта в любой момент.', minutes: 4, lang: 'html', file: 'git log',
        code: 'Новый цвет заголовка     — Айгуль, 30 окт\nЦена на бороду           — Эмир,   29 окт\nПервая версия сайта      — Айгуль, 28 окт\n\n# к любому снимку можно вернуться\n# видно, кто, когда и что поменял',
        items: [['Снимки', 'Коммит — снимок всех файлов проекта с подписью: что сделано.', 'commit — коммит'], ['Откат', 'Сломали — вернулись к рабочей версии. Без копий файлов.', 'version control — контроль версий'], ['Команда', 'Несколько человек работают над одним сайтом и не затирают друг друга. Это урок 16.', 'collaboration — совместная работа']],
        notes: 'Git ≠ GitHub. Git — программа на компьютере. GitHub — сайт, где хранят репозитории (урок 15).' },
      { type: 'theory', tag: 'терминал', section: 'Git', title: 'Терминал в <em>VS Code</em>', lead: 'Git управляется командами. Терминал — окно для них.', minutes: 3, lang: 'html', file: 'Terminal',
        code: '$ pwd              # где я? путь к папке\n$ ls               # что в папке\n$ cd joint         # зайти в папку joint\n$ cd ..            # выйти на уровень выше\n\n$ git --version    # git установлен?',
        items: [['Открыть', 'VS Code → Terminal → New Terminal (Ctrl+`). Он сразу в папке проекта.', 'terminal — терминал'], ['Команда', 'Пишем строку, Enter. `$` в примерах не набираем — это приглашение.', 'command — команда'], ['Папка важна', 'git работает в той папке, где открыт терминал. Не там — «not a git repository».', 'working directory — рабочая папка']],
        notes: 'cd .. — те же две точки, что в путях урока 4. Хорошая связка.' },
      { type: 'zones', tag: 'три зоны', section: 'Три зоны', title: 'Три зоны <em>Git</em>', lead: 'Файлы путешествуют: рабочая папка → индекс → репозиторий.', minutes: 8, steps: 7, notes: 'Аналогия: индекс — коробка для посылки, коммит — отправленная посылка с описью. Можно складывать в коробку по одному предмету (add файл), а отправить одним коммитом.' },
      { type: 'theory', tag: 'цикл', section: 'Три зоны', title: 'Цикл: <em>add → commit</em>', lead: 'Четыре команды на каждый день.', minutes: 4, lang: 'html', file: 'Terminal',
        code: '$ git init                     # один раз\n$ git status --short           # что изменилось\n$ git add .                    # всё в индекс\n$ git add style.css            # или один файл\n$ git commit -m "Цвет кнопок"  # снимок\n$ git log --format=%s          # история',
        items: [['status', 'Первым делом и после каждой команды. `??` — новый, `M` — изменён, `A` — в индексе.', 'status — состояние'], ['add', 'Выбираем, что войдёт в снимок. Точка — всё в текущей папке.', 'stage — подготовить'], ['commit -m', 'Снимок индекса с сообщением. Без -m откроется редактор — для начала пишем -m.', 'commit message — сообщение коммита']],
        notes: 'Если открылся редактор vim — :q! и Enter, затем commit с -m. Это частая паника на первом уроке.' },
      { type: 'cards', tag: 'статусы', section: 'Три зоны', title: 'Что говорит <em>status</em>', lead: 'Короткий статус — две колонки: индекс и рабочая папка.', minutes: 2,
        cards: [['??', 'новый', '?? notes.txt', 'Git видит файл, но не следит за ним.', 'untracked', '#6b6f7b'], ['A', 'добавлен', 'A  index.html', 'Новый файл в индексе — войдёт в коммит.', 'added', '#3f8a12'], ['M', 'изменён', ' M style.css', 'Файл изменён после коммита. M слева — уже в индексе.', 'modified', '#c2531d'], ['(пусто)', 'чисто', 'нет вывода', 'Всё как в последнем коммите.', 'clean', '#1d7fb8']],
        notes: 'В полном git status то же самое, но длинно и на языке системы. Короткий удобнее сверять.' },
      { type: 'theory', tag: 'log и restore', section: 'История', title: 'Смотреть и <em>возвращать</em>', lead: 'log, diff и restore.', minutes: 4, lang: 'html', file: 'Terminal',
        code: '$ git log --format=%s     # только сообщения\n$ git log                 # подробно: автор, дата\n$ git diff                # какие строки изменились\n$ git diff --name-only    # только имена файлов\n$ git restore index.html  # вернуть из коммита',
        items: [['log', 'История: новые сверху. Полный log выходит по q.', 'log — журнал'], ['diff', 'Разница с последним коммитом: красное убрано, зелёное добавлено.', 'diff — разница'], ['restore', 'Отменяет незакоммиченные правки файла. Осторожно: правки пропадут.', 'restore — восстановить']],
        notes: 'git log и git diff открываются в «просмотрщике»: листать — стрелки, выйти — q. Покажите вживую.' },
      { type: 'theory', tag: 'хорошие коммиты', section: 'История', title: '.gitignore и <em>сообщения</em>', lead: 'Что не коммитим и как подписываем.', minutes: 3, lang: 'html', file: '.gitignore',
        code: '# .gitignore — по строке на исключение\nnotes.txt\ndrafts/\n.DS_Store\n\n# сообщения коммитов\n✓ Цена на бороду\n✓ Меню по центру на телефоне\n✗ правки   ✗ 123   ✗ fix',
        items: [['.gitignore', 'Файлы и папки, которых не должно быть в истории: личное, черновики, пароли, системный мусор.', 'gitignore — игнорируемые файлы'], ['Сообщение', 'Что изменилось — коротко и по делу. Через месяц вы сами будете это читать.', 'commit message — сообщение'], ['Маленькие коммиты', 'Одна задача — один коммит. Легче найти и откатить.', 'atomic commit — атомарный коммит']],
        notes: 'Пароль, попавший в коммит, остаётся в истории навсегда, даже если удалить файл потом. Поэтому .gitignore — до первого коммита.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Что <em>войдёт</em> в коммит?', lead: 'Изменили два файла.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git status --short\n M index.html\n M style.css\n$ git add style.css\n$ git commit -m "Цвет кнопок"', question: 'Что попадёт в коммит?', choices: ['Только style.css', 'Оба файла', 'Ничего', 'Только index.html'], correct: 0,
        explain: 'В коммит идёт только то, что в индексе. index.html останется изменённым — `M`.', notes: '' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Ученик пишет команду и видит ошибку.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git status\nfatal: not a git repository\n(or any of the parent directories): .git', question: 'В чём причина?', choices: ['Терминал открыт не в папке проекта или не было git init', 'Git не установлен', 'Нет интернета', 'Нужен GitHub-аккаунт'], correct: 0,
        explain: 'git ищет .git в текущей папке и выше. pwd — где вы, cd — перейти в папку проекта, или git init.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что это <em>значит</em>?', lead: 'Верхний ряд — вывод status, нижний — команды.', minutes: 3, notes: '' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему Git <em>не сохранил</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Главный инструмент отладки — git status после каждой команды.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>история сайта</em>', lead: 'Репозиторий, .gitignore, два коммита и откат правки.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Начните с проверки git --version у каждого.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>по одному</em>', lead: 'В коммит — только то, что в индексе.', minutes: 15, notes: 'Подсказка: «какой статус сейчас? что в индексе?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают историю в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: история сайта барбершопа — три коммита и откат. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Коммит пустой', problem: 'Хотели сохранить в истории новый цвет кнопок, а Git пишет «nothing added to commit».', ask: 'Какой шаг пропустили?', task: 'Сохранить в истории новый цвет кнопок.', got: 'Git: «nothing added to commit».', lang: 'html', file: 'Terminal', bad: '$ git commit -m "Цвет кнопок"\nnothing added to commit', good: '$ git add style.css\n$ git commit -m "Цвет кнопок"', why: 'Коммит берёт только индекс. Сначала add — потом commit.' },
      { title: 'Репозиторий не там', problem: 'Хотели репозиторий в папке проекта, а Git следит за всей домашней папкой.', ask: 'Что нужно было проверить до git init?', task: 'Репозиторий в папке проекта.', got: 'Git следит за всей домашней папкой.', lang: 'html', file: 'Terminal', bad: '$ git init\n# в домашней папке пользователя', good: '$ cd ~/Desktop/homework\n$ git init', why: 'init в чужой папке превратит её в репозиторий целиком. Сначала pwd и cd в папку проекта.' },
      { title: 'История непонятная', problem: 'В истории десять коммитов «правки» — непонятно, что и когда меняли.', ask: 'Каким должно быть сообщение коммита?', task: 'По истории понятно, что и когда меняли.', got: 'В истории десять коммитов «правки».', lang: 'html', file: 'Terminal', bad: '$ git commit -m "правки"', good: '$ git commit -m "Меню по центру на телефоне"', why: 'Через месяц «правки» ничего не скажут. Сообщение — что изменилось.' },
      { title: 'Секрет в истории', problem: 'В историю попал файл passwords.txt.', ask: 'Как не пускать такие файлы в репозиторий?', task: 'В репозиторий попадает только код сайта.', got: 'В истории оказался passwords.txt.', lang: 'html', file: 'Terminal', bad: '$ git add .\n# в папке был passwords.txt', good: '# .gitignore\npasswords.txt\n$ git add .', why: 'Однажды закоммиченный файл остаётся в истории. Исключаем через .gitignore ДО add.' },
      { title: 'Не выйти из редактора', problem: 'Хотели сделать коммит, а открылся непонятный редактор, из которого не выйти.', ask: 'Что забыли в команде?', task: 'Сделать коммит.', got: 'Открылся непонятный редактор, из него не выйти.', lang: 'html', file: 'Terminal', bad: '$ git commit\n# непонятный редактор, не выйти', good: '# в редакторе: Esc, :q! и Enter\n$ git commit -m "Сообщение"', why: 'Без -m Git открывает редактор для сообщения. Выход — :q!, потом коммит с -m.' },
      { title: 'Пропали все правки', problem: 'Хотели отменить правки в одном файле, а пропали несохранённые правки во всех.', ask: 'Что не так в команде?', task: 'Отменить правки в одном файле.', got: 'Пропали несохранённые правки во всех файлах.', lang: 'html', file: 'Terminal', bad: '$ git restore .\n# пропали ВСЕ несохранённые правки', good: '$ git restore index.html', why: 'restore безвозвратно отменяет правки. Указывайте конкретный файл и сначала смотрите status.' },
    ],

    practice: {
      joint: {
        title: 'История сайта кофейни', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Сайт готов. Шаги — в <b>TASK.md</b>, команды пишем в терминале VS Code.',
        tasks: [
          ['Репозиторий', 'git init · status --short', 'НОВОЕ: init'],
          ['Исключения', '.gitignore', 'НОВОЕ: игнор'],
          ['Первый коммит', 'add . · commit -m', 'НОВОЕ: снимок'],
          ['Что изменилось', 'status · diff --name-only', 'НОВОЕ: M'],
          ['Второй коммит', 'log --format=%s', 'НОВОЕ: история'],
          ['Откат', 'git restore', 'НОВОЕ: вернуть'],
        ],
      },
      solo: {
        title: 'Коммиты по одному', files: 'TASK.md · index.html · style.css', flow: FLOW, tip: 'Шаги — в TASK.md.',
        tasks: [
          ['Репозиторий', 'init', 'как на уроке'],
          ['Только разметка', 'add index.html', 'A в статусе'],
          ['Первый коммит', 'commit -m', 'style.css вне'],
          ['Второй коммит', 'add style.css', 'две точки'],
        ],
      },
    },

    glossary: [
      ['Контроль версий', 'version control', '«версионирование»', 'Git'],
      ['Репозиторий', 'repository', '«репа»', '.git'],
      ['Рабочая папка', 'working directory', '«рабочая копия»', 'файлы проекта'],
      ['Индекс', 'staging area', '«стейджинг»', 'git add'],
      ['Коммит', 'commit', '«коммит»', 'commit -m'],
      ['Сообщение коммита', 'commit message', '«месседж»', '"Цена на бороду"'],
      ['Состояние', 'status', '«статус»', 'status --short'],
      ['Журнал', 'log', '«лог»', 'git log'],
      ['Разница', 'diff', '«дифф»', 'git diff'],
      ['Восстановить', 'restore', '«ресторить»', 'git restore'],
      ['Неотслеживаемый', 'untracked', '«антрекед»', '??'],
      ['Изменённый', 'modified', '«модифайд»', 'M'],
      ['Исключения', '.gitignore', '«гитигнор»', 'drafts/'],
      ['Терминал', 'terminal', '«терминал», «консоль»', 'Ctrl+`'],
    ],

    summary: [
      ['Git', 'version control', ['История проекта: снимки-коммиты.', 'Можно вернуться к любой версии.', 'Git — программа, GitHub — сайт.']],
      ['Три зоны', 'areas', ['Рабочая папка — файлы как есть.', 'Индекс — что войдёт в коммит.', 'Репозиторий (.git) — история.']],
      ['Цикл', 'add → commit', ['`git status --short` — что изменилось.', '`git add .` или `git add файл`.', '`git commit -m "что сделано"`.']],
      ['История', 'log · diff', ['`git log --format=%s` — сообщения.', '`git diff` — изменённые строки.', 'Выход из просмотра — q.']],
      ['Откат', 'restore', ['`git restore файл` — из последнего коммита.', 'Незакоммиченные правки пропадут.', 'Сначала status.']],
      ['Порядок', '.gitignore · сообщения', ['.gitignore — до первого коммита.', 'Пароли и личное — не в историю.', 'Сообщение: что изменилось.']],
    ],
    exceptions: [
      'git работает в папке, где открыт терминал: сначала pwd.',
      'Коммит берёт только индекс — без add ничего не сохранится.',
      '`git add .` добавляет всё в текущей папке — сначала status.',
      'Без -m открывается редактор; выход из vim — :q!',
      'Закоммиченный пароль остаётся в истории даже после удаления.',
      '.gitignore не скрывает файлы, которые уже в коммите.',
      'restore отменяет правки безвозвратно.',
      'log и diff выходят по q.',
      'Пустой короткий статус — это хорошо: всё сохранено.',
      'Git ≠ GitHub: сегодня работаем без интернета.',
    ],
  };
})();
