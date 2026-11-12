/* Git #4. Проект в паре — сайт из трёх страниц: ветки, Pull Request, ревью, GitHub Pages и защита. */
(() => {
  // Свой вид «Проект по шагам»: кто что делает, чек-лист MVP и файлы/ветки на каждом этапе
  const ALL = ['Репозиторий на двоих', 'Общая шапка на 3 страницах', 'Главная', 'Услуги: адаптивная сетка', 'Контакты: форма', 'Два PR с ревью', 'Сайт на GitHub Pages', 'README: кто что делал'];
  const P = [
    { h: 'старт', who: [['Пара', 'тема, роли, кто какие файлы'], ['Капитан', 'каркас и общие стили']], done: 0, paths: ['index.html — А', 'services.html — Б', 'contacts.html — А', 'style.css — договорились'], say: 'Сначала договор: кто какие файлы делает. Свой файл — свой код, конфликтов почти не будет.' },
    { h: '0:10', who: [['Капитан', 'init · push · Collaborators'], ['Напарник', 'принять приглашение · clone']], done: 1, paths: ['github.com/<логин>/master-site', 'main'], say: 'Капитан создаёт репозиторий с каркасом и приглашает напарника. Напарник клонирует — у обоих одинаковый main.' },
    { h: '0:20', who: [['Студент А', 'feature/home: главная, шапка'], ['Студент Б', 'feature/services: сетка услуг']], done: 2, paths: ['main', 'feature/home', 'feature/services'], say: 'Каждый — в своей ветке. Пока ветки не слиты, работа друг другу не мешает.' },
    { h: '0:40', who: [['Студент А', 'PR feature/home → ревьюит Б'], ['Студент Б', 'PR feature/services → ревьюит А']], done: 4, paths: ['PR #1 feature/home', 'PR #2 feature/services'], say: 'Готово — Pull Request. Ревьюит напарник: пути, alt, заголовки, БЭМ, адаптив. Approve → Merge.' },
    { h: '0:50', who: [['Оба', 'switch main · pull'], ['Студент А', 'feature/contacts: форма']], done: 5, paths: ['main (слиты 2 PR)', 'feature/contacts'], say: 'После слияния — оба pull. Следующая задача — новая ветка от свежего main.' },
    { h: '1:10', who: [['Капитан', 'Settings → Pages'], ['Оба', 'проверка с телефонов']], done: 7, paths: ['https://<логин>.github.io/master-site/'], say: 'Сайт по ссылке. Проверяем на телефонах: меню, сетка, форма. Ошибки — новые маленькие PR.' },
    { h: 'защита', who: [['Пара', '3 минуты: сайт, PR, кто что делал'], ['Группа', 'вопросы и отзыв']], done: 8, paths: ['ссылка на сайт', 'ссылки на PR', 'README.md'], say: 'Защита: открываем сайт на проекторе, показываем адаптив, PR с ревью и рассказываем, как делили работу.' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Работаем ВДВОЁМ: шаги — в <b>TASK.md</b>', 'Команда → <b>Enter</b> → сверить вывод по «Проверьте:»'];

  window.LESSON = {
    track: 'git', n: 4, title: 'Проект в паре',
    materials: {
      joint: { title: 'Вместе: старт проекта в паре', files: ['TASK.md', 'index.html', 'contacts.html', 'style.css'] },
      solo: { title: 'Самостоятельно: ревью страницы напарника', files: ['contacts.html'] },
      homework: { title: 'Домашнее задание: сайт команды', files: ['index.html'] },
    },
    platform: {
      homework: `«Сайт команды»

Проект в паре — итог блока HTML&CSS + Git. Сайт сервис-центра из трёх страниц: главная, услуги с адаптивной сеткой и контакты с формой. Один репозиторий на двоих, каждый в своей ветке и своих файлах, слияние через Pull Request с ревью напарника, публикация на GitHub Pages.

Как делать:
1. Скачайте homework.zip — каркас и ТЗ в комментариях index.html (MVP-чек-лист из 7 шагов).
2. Капитан создаёт репозиторий и приглашает напарника (как на уроке). Договоритесь, кто какие файлы делает.
3. Каждая задача — своя ветка и Pull Request. Ревьюит напарник.
4. Сверяйте результат с проверке в index.html.

Что нужно сделать:
• общая шапка и меню на трёх страницах;
• каркас header, main, footer и один h1;
• главная с кнопкой;
• услуги: адаптивная сетка;
• контакты: форма с подписями;
• живая кнопка;
• GitHub Pages и README.

В README.md ответьте на 3 вопроса. На платформе пришлите ссылку на сайт и ссылки на два PR с ревью.
Защита — на следующем занятии, 3 минуты на пару.`,
    },

    cover: {
      h1: 'Один сайт,<br><span>две головы</span>',
      sub: 'Итог блока: сайт из трёх страниц в паре. Каждый в своей ветке, слияние через Pull Request с ревью, публикация на GitHub Pages и защита проекта.',
      pills: ['пара', 'роли', 'ветки', 'Pull Request', 'ревью', 'GitHub Pages', 'MVP', 'защита'],
      caption: 'команда',
      html: '<div class="pp-cover"><div><b>Студент А</b><span>feature/home</span><span>feature/contacts</span></div><div><b>Студент Б</b><span>feature/services</span><span>ревью PR #1</span></div><div class="pp-cover-site">🌐 master-site</div></div>',
    },
    end: {
      h1: 'Разделили файлы.<br><em>Слили через PR.</em>',
      p: 'В паре сначала договариваемся, кто какие файлы делает. Каждая задача — своя ветка, готово — Pull Request, ревьюит напарник. После слияния — pull. Сайт на Pages, README и защита. Это и есть командная разработка.',
      tags: ['договор о файлах', 'feature/…', 'Pull Request + ревью', 'GitHub Pages', 'README.md'],
      next: 'Итоговый тест блока: HTML, CSS и Git — по ссылке от преподавателя. Потом блок 2: JavaScript.',
    },

    views: {
      // Проект по этапам: время, кто что делает, чек-лист MVP, файлы и ветки
      plan(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const times = P.map((x, k) => '<div class="hk-time' + (k === i ? ' now' : k < i ? ' past' : '') + '">' + x.h + '</div>').join('');
        const who = t.who.map(([w, task]) => '<div class="hk-who"><b>' + h.esc(w) + '</b><span>' + h.esc(task) + '</span></div>').join('');
        const list = ALL.map((x, k) => '<div class="hk-check' + (k < t.done ? ' done' : '') + '">' + (k < t.done ? '✓ ' : '○ ') + h.esc(x) + '</div>').join('');
        const paths = t.paths.map((p) => '<span>' + h.esc(p) + '</span>').join('');
        return '<div class="pair hk-pair"><div class="pane left"><div class="pane-heading"><span>проект по шагам</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div><div class="hk-times">' + times + '</div><div class="hk-team">' + who + '</div>' + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + '</div>'
          + '<div class="hk-list"><span class="caps">чек-лист MVP · ' + t.done + ' / ' + ALL.length + '</span>' + list + '</div>'
          + '<div class="hk-paths"><span class="caps">файлы, ветки, ссылки</span><div>' + paths + '</div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что делать, если…', cols: 4,
        items: [['общий style.css', "", ""], ['напарник молчит', "", ""], ['конфликт в PR', "", ""], ['PR без описания', "", ""],
          ['alt пустой', "", ""], ['сайт 404', "", ""], ['10 мин до демо', "", ""], ['готово раньше', "", ""]],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: "" },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок Git #3</em>', lead: 'Хотите влить свою ветку в main.', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git branch\n* feature/home\n  main', question: 'Что сделать в команде?', choices: ['push ветки и Pull Request — влить через ревью', 'git merge main', 'git push --force в main', 'Скопировать файлы напарнику'], correct: -1,
        explain: "", notes: "" },
      { type: 'theory', tag: 'роли', section: 'Пара', title: 'Как делить <em>работу</em>', lead: 'Конфликты почти исчезают, если каждый правит свои файлы.', minutes: 4, lang: 'html', file: 'договор пары',
        code: 'master-site/\n  index.html     ← Студент А\n  services.html  ← Студент Б\n  contacts.html  ← Студент А\n  style.css      ← общий: А — шапка и кнопки,\n                   Б — сетка услуг\n  README.md      ← оба',
        items: [['Капитан', 'Создаёт репозиторий, приглашает напарника, включает Pages.', 'repository owner — владелец'], ['Свои файлы', 'Каждый делает свои страницы. Общий style.css — делим по разделам.', 'ownership — зона ответственности'], ['Общее заранее', 'Шапку и классы БЭМ договариваемся сделать одинаково ДО работы.', 'convention — договорённость']],
        notes: "" },
      { type: 'plan', tag: 'проект по шагам', section: 'Пара', title: 'Проект <em>по шагам</em>', lead: 'Кто что делает, что готово и где лежит.', minutes: 7, steps: 7, notes: "" },
      { type: 'cards', tag: 'mvp', section: 'MVP', title: 'Что такое <em>MVP</em>', lead: 'Минимальная версия, которую не стыдно показать.', minutes: 3,
        cards: [['3 страницы', 'главная · услуги · контакты', 'header · main · footer', 'Общее меню на всех трёх.', 'уроки HTML #3–#4', '#1d7fb8'], ['Адаптив', 'телефон → компьютер', '375 · 768 · 1200', 'Проверка в режиме устройства.', 'уроки HTML #10, #12', '#3f8a12'], ['Форма', 'запись', 'label · required', 'Подписи у каждого поля.', 'урок HTML #13', '#7b45d6'], ['Git', 'команда', 'ветки · PR · ревью', 'Два PR — по одному от каждого.', 'уроки Git #1–#3', '#c2531d'], ['Ссылка', 'Pages + README', 'кто что делал', 'Открывается с телефона.', 'урок Git #2', '#c8364a']],
        notes: "" },
      { type: 'theory', tag: 'ревью', section: 'Ревью', title: 'На что смотреть <em>в ревью</em>', lead: 'Чек-лист из всего блока.', minutes: 4, lang: 'html', file: 'чек-лист ревью',
        code: '□ ссылки и картинки открываются (пути, регистр)\n□ у картинок осмысленный alt\n□ один h1, уровни без пропусков\n□ header · nav · main · footer, а не div\n□ классы по БЭМ, без style в тегах\n□ на телефоне всё влезает\n□ у полей формы label и name',
        items: [['Вежливо', 'Комментарий к строке: что не так и как исправить. Хвалим удачное.', 'code review — ревью'], ['Конкретно', '«alt пустой — опиши, что на фото», а не «плохо».', 'actionable — по делу'], ['Approve', 'Одобряем, когда всё по чек-листу. Иначе — Request changes.', 'approve — одобрить']],
        notes: "" },
      { type: 'theory', tag: 'защита', section: 'Защита', title: 'Защита: <em>3 минуты</em>', lead: 'Что показать группе.', minutes: 3, lang: 'html', file: 'план защиты',
        code: '0:00  сайт по ссылке на проекторе\n0:40  телефон: меню, сетка, форма\n1:20  GitHub: два PR, комментарий ревью\n2:00  кто что делал, что было трудно\n2:40  вопросы группы',
        items: [['Сайт живой', 'Открываем по ссылке Pages, не с компьютера. Проверено заранее.', 'demo — демонстрация'], ['История', 'PR и ревью показывают, как работали вдвоём.', 'workflow — процесс'], ['Честно', 'Что не успели и что сделали бы дальше — тоже результат.', 'retrospective — ретроспектива']],
        notes: "" },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Как <em>не поссориться</em> с Git?', lead: 'Двое делают сайт из трёх страниц.', minutes: 2, lang: 'html', file: 'план',
        code: 'А: index.html, contacts.html\nБ: services.html\nstyle.css — ?', question: 'Как лучше с общим style.css?', choices: ['Договориться: кто какие разделы пишет, и сливать через PR', 'Оба правят всё подряд и пушат с --force', 'Каждый делает свой style2.css и не подключает', 'Не трогать CSS'], correct: -1,
        explain: "", notes: "" },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Напарник неделю работал в main и прислал «готово».', minutes: 2, lang: 'html', file: 'Terminal',
        code: '$ git log --format=%s\nправки\n123\nfix\nвсё готово', question: 'Что поправить в процессе?', choices: ['Ветка на задачу, понятные сообщения и PR с ревью', 'Ничего — главное результат', 'Удалить историю', 'Работать в разных репозиториях'], correct: -1,
        explain: "", notes: "" },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что делать, <em>если…</em>', lead: 'Ситуации из командных проектов.', minutes: 3, notes: "" },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Что ломает <em>проект в паре</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 4, notes: "" },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>старт в паре</em>', lead: 'Репозиторий на двоих, две ветки, два PR с ревью, Pages.', minutes: 35, notes: "" },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>ревью</em>', lead: 'Страница напарника с шестью ошибками — найдите и исправьте по чек-листу.', minutes: 15, notes: "" },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: "" },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь проект на одном экране.', minutes: 3, notes: "" },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно они мешают сдать проект вовремя.', minutes: 2, notes: "" },
      { type: 'end', section: 'Итог', minutes: 1, notes: "" },
    ],

    bugs: [
      { title: 'Конфликт при слиянии', problem: 'Хотели влить ветку напарника, а Git пишет CONFLICT в index.html.', ask: 'Почему возник конфликт и как его избежать?', task: 'Влить ветку напарника без проблем.', got: 'CONFLICT в index.html.', file: 'Terminal', bad: '# А и Б правят index.html\n$ git merge feature/home\nCONFLICT (content): index.html', good: "", why: "" },
      { title: 'В PR старые конфликты', problem: 'Сделали ветку для формы — и в Pull Request приехали старые конфликты.', ask: 'От какого main нужно было начинать?', task: 'Ветка для формы от свежего кода.', got: 'В PR приехали старые конфликты.', file: 'Terminal', bad: '$ git switch -c feature/form\n# ветка от старого main', good: "", why: "" },
      { title: 'Напарник не может отправить', problem: 'Напарник пытается отправить ветку в общий репозиторий и получает «Permission denied».', ask: 'Чего не сделал капитан?', task: 'Напарник отправляет свою ветку в общий репозиторий.', got: 'Permission denied.', file: 'Terminal', bad: '$ git push\nPermission denied to partner', good: "", why: "" },
      { title: 'Сайт разваливается', problem: 'На каждой странице своя шапка — сайт «разваливается».', ask: 'О чём забыли договориться?', task: 'На всех страницах одинаковая шапка.', got: 'На каждой странице шапка своя.', lang: 'html', bad: '<!-- index.html -->\n<nav><a href="index.html">Главная</a></nav>\n<!-- services.html -->\n<div class="menu">…</div>', good: "", why: "" },
      { title: 'Ошибка прошла в main', problem: 'Ошибку пропустили на ревью — она уже в main.', ask: 'Каким должно быть ревью?', task: 'Ревью находит ошибки до слияния.', got: 'Ошибку пропустили — она уже в main.', file: 'GitHub', bad: 'Комментарий: ок\nApprove', good: "", why: "" },
      { title: 'На сайте половина', problem: 'На сайте GitHub Pages только половина страниц.', ask: 'Какую ветку публикует Pages?', task: 'На сайте все страницы проекта.', got: 'На сайте только половина страниц.', file: 'Settings → Pages', bad: 'Branch: feature/home\n# на сайте половина страниц', good: "", why: "" },
    ],

    practice: {
      joint: {
        title: 'Старт проекта в паре', files: 'TASK.md · index.html · contacts.html · style.css', flow: FLOW, tip: 'Работаем вдвоём. Капитан — у кого архив, напарник получает проект через GitHub.',
        tasks: [
          ['Капитан: репозиторий', 'push · Collaborators', 'урок Git #2'],
          ['Напарник: клон', 'git clone', 'урок Git #2'],
          ['Свои ветки', 'feature/home · feature/contacts', 'урок Git #3'],
          ['PR и ревью', 'Approve · Merge', 'НОВОЕ: ревью напарника'],
          ['Свежий main', 'switch main · pull', 'урок Git #3'],
          ['Уборка', 'branch -d · push --delete', 'урок Git #3'],
          ['Сайт', 'Settings → Pages', 'урок Git #2'],
        ],
      },
      solo: {
        title: 'Ревью страницы напарника', files: 'contacts.html · index.html · style.css', flow: ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Открыть <b>contacts.html</b> в браузере', 'Пункт чек-листа → исправить → <b>Ctrl+S</b> → <b>F5</b> → «Проверьте:»'], tip: 'Шесть ошибок — по одной на пункт чек-листа ревью. Чек-лист — в комментарии contacts.html.',
        tasks: [
          ['Ссылки и картинки', 'путь · регистр · alt', 'уроки HTML #3–#4'],
          ['Заголовки', 'h1 → h2', 'урок HTML #3'],
          ['Семантика', 'div → footer', 'урок HTML #4'],
          ['Форма', 'label for · id · name', 'урок HTML #13'],
          ['Стили', 'style → class', 'урок HTML #5'],
        ],
      },
    },

    glossary: [
      ['Минимальный продукт', 'MVP', '«эм-ви-пи»', 'чек-лист'],
      ['Соавтор репозитория', 'collaborator', '«коллаборатор»', 'Settings → Collaborators'],
      ['Владелец', 'owner', '«овнер»', 'капитан'],
      ['Ветка задачи', 'feature branch', '«фича-ветка»', 'feature/home'],
      ['Запрос на слияние', 'Pull Request', '«пиар»', 'PR #1'],
      ['Проверка кода', 'code review', '«ревью»', 'комментарий к строке'],
      ['Одобрить', 'approve', '«апрув»', 'Approve'],
      ['Попросить правки', 'request changes', '«реквест ченджес»', 'Request changes'],
      ['Договорённость', 'convention', '«конвенция»', 'БЭМ, шапка'],
      ['Демонстрация', 'demo', '«демо»', '3 минуты'],
      ['Описание проекта', 'README', '«ридми»', 'кто что делал'],
      ['Публикация', 'deploy', '«деплой»', 'GitHub Pages'],
      ['Ретроспектива', 'retrospective', '«ретро»', 'что улучшить'],
      ['Зона ответственности', 'ownership', '«овнершип»', 'свои файлы'],
    ],

    summary: [
      ['Договор', 'roles', ['Капитан: репозиторий, приглашение, Pages.', 'Каждый — свои файлы.', 'Общее (шапка, БЭМ) — заранее.']],
      ['Ветки', 'feature branches', ['Задача — своя ветка от свежего main.', 'Понятные сообщения коммитов.', 'Готово — push ветки.']],
      ['PR и ревью', 'pull request', ['Описание: что сделано.', 'Ревьюит напарник по чек-листу.', 'Approve → Merge → оба pull.']],
      ['MVP', 'minimum viable product', ['3 страницы с общим меню.', 'Адаптивная сетка и форма.', 'Сайт на Pages, README.']],
      ['Ревью', 'checklist', ['Пути, alt, заголовки.', 'Семантика, БЭМ, без style.', 'Телефон и форма.']],
      ['Защита', 'demo', ['Сайт по ссылке и с телефона.', 'Два PR с ревью.', 'Кто что делал, что было трудно.']],
    ],
    exceptions: [
      'Два человека в одном файле — почти гарантированный конфликт.',
      'Новую ветку — только от свежего main (pull).',
      'Без приглашения в Collaborators напарник не сможет push.',
      'Шапку делаем одинаковой на всех страницах — договор заранее.',
      'Ревью «ок» без проверки пропускает ошибки в main.',
      'push --force в общий репозиторий — никогда.',
      'Pages публикует main — готовое должно быть там.',
      'Регистр в путях на Pages важен (урок HTML #4).',
      'За 10 минут до защиты новое не начинаем — только исправления.',
      'Закончили раньше — помогите напарнику: это тоже командная работа.',
    ],
  };
})();
