/* Next.js #1. Страницы из папок (урок по выбору группы, 02.01.2027).
   Порядок слайдов docs/STANDARD.md §2.6.0. Версия Next.js 16.5.3, React 19. Коды ответов, тексты ошибок TypeScript и HTML на слайдах
   взяты из настоящего запуска (next dev, next build, next start). Проект project/: сайт собирается и запускается на каждом шаге, вывод записан. */
(() => {
  window.LESSON = {
    track: 'plus', n: 9, no: 1, tech: 'Next.js', title: 'Страницы из папок', standard: 2,
    methods: ['Link', 'params', 'notFound', 'metadata', 'generateMetadata'],
    materials: {
      joint: { title: 'Практика: сайт турклуба', files: ['TASK.ts', 'app/layout.tsx', 'app/data.ts', 'package.json'] },
      solo: { title: 'Дополнительно: приют для котов', files: ['TASK.ts', 'app/layout.tsx', 'app/page.tsx', 'app/data.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: сайт пиццерии', files: ['TASK.ts', 'app/layout.tsx', 'app/data.ts', 'package.json'] },
    },
    platform: {
      homework: `«Сайт пиццерии»

Пиццерии нужен сайт, который находит поиск: у каждой пиццы своя страница, своё название на вкладке и ссылка, которую можно отправить другу.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install. Next.js большой, подождите пару минут.
3. Запуск: npm run dev, потом откройте http://localhost:3000. Сначала там 404: страниц ещё нет.
4. ТЗ в файле TASK.ts. Новые папки и файлы создавайте внутри папки app.
5. Проверка типов: npm run check, ошибок быть не должно.

Что нужно сделать (7 шагов):
• шапка, подвал и название на вкладке для всего сайта;
• главная и контакты;
• меню с ценами;
• одна страница на все пиццы: /menu/diabola, /menu/lagman;
• своя страница 404;
• название пиццы на вкладке;
• похожие пиццы.
Бонус: рамка только для раздела меню.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        ['Объяснить, зачем сайту сборка страницы на сервере', 'ssr', 'Next.js присылает готовый HTML: текст видят поиск и мессенджеры'],
        ['Создать страницу с нужным адресом', 'pages', 'Папка это адрес, файл `page.tsx` делает её страницей'],
        ['Собрать общую рамку для всех страниц', 'layout', '`layout.tsx` рисует шапку, страница встаёт на место `children`'],
        ['Показать запись по адресу', 'params', 'Папка `[id]` ловит слово из адреса, читаем его через `await params`'],
        ['Ответить кодом 404, когда записи нет', 'missing', '`notFound()` отдаёт код 404, вкладку называет `generateMetadata`'],
      ],
    },
    end: { next: 'Next.js #2: данные на сервере.' },

    scene: { main: { steps: [
      { art: 'pantry', label: 'Набор продуктов', items: ['Мука', 'Сыр', 'Томаты', 'Рецепт'], mark: 3, say: 'Вам привезли продукты и рецепт. Еды пока нет: готовить будете сами, на своей кухне.' },
      { art: 'hatch', label: 'Готовая пицца', note: ['пицца'], back: 'пицца', say: 'Заказали в кафе. Готовит кухня кафе, вам отдают готовую пиццу: можно сразу есть.' },
      { art: 'browser', label: 'Страница Next.js', url: '/memes/cat', tab: 'Кот', page: ['Кот за клавиатурой', 'Печатает быстрее всех'], say: 'Next.js готовит страницу на сервере. В браузер приходит HTML, в котором уже есть весь текст.' },
    ], sum: 'Vite присылает рецепт и пустую страницу, Next.js присылает готовую.', term: 'server-side rendering — сборка страницы на сервере' } },

    guess: {
      // ответы проверены запуском: next dev, Next.js 16.5.3
      paths: {
        prompt: 'какой адрес?', cols: 2, file: 'app/',
        items: [
          ['// файл\napp/page.tsx', '/', 'string', 'Какой адрес?', 'Папка app это начало сайта, её имени в адресе нет.'],
          ['// файл\napp/winter/day/page.tsx', '/winter/day', 'string', 'Какой адрес?', 'Папка в папке: в адресе слово за словом.'],
          ['// файл\napp/tours/list.tsx', 'адреса нет', 'undefined', 'Какой адрес?', 'Страницей становится только `page.tsx`. Файл list.tsx это обычный компонент.'],
          ['// папка winter, а в ней\n// только папка day\napp/winter/day/page.tsx', '404', 'undefined', 'Что на /winter?', 'В самой папке winter нет `page.tsx`, значит страницы /winter нет.'],
        ],
      },
    },

    slides: [
      { self: 'Сегодня первый урок Next.js. Это React, у которого есть сервер: он собирает страницу и отдаёт готовый HTML.\n\nНовых программ ставить не нужно: хватит Node.js и VS Code. Перед практикой сделайте npm install: Next.js большой, скачивание займёт пару минут.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Новых программ не нужно, хватит Node.js 20.9 или новее. Пакет большой (в папке node_modules больше 400 МБ), поэтому npm install запустите в начале урока, пусть идёт фоном. Прочитайте вслух пять пунктов.' },
      { self: 'Разминка по уроку React #7. Там адреса страниц записывали в коде: у каждого Route свой path.\n\nСегодня адрес станет именем папки, а двоеточие превратится в квадратные скобки.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Route</em>', lead: 'Урок React #7: адрес выбирает компонент.', minutes: 1.5,
        code: '<Route path="film/:id" element={<Film />} />\n\n// адрес: /film/shrek\nconst { id } = useParams();', question: 'Что лежит в id?',
        choices: ['Число', 'Строка "shrek"', 'Весь адрес', 'undefined'], correct: 1,
        explain: ':id ловит одно слово из адреса, и это всегда строка. В Next.js будет так же, только вместо :id папка [id].',
        notes: 'Голосование. Напомните, что маршруты перечисляли в App.tsx руками. Сегодня этот список исчезнет.' },
      { self: 'Разминка по уроку JavaScript #22. Функция async всегда возвращает Promise, значение достают через await.\n\nСегодня await понадобится, чтобы прочитать адрес страницы.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>await</em>', lead: 'Урок JavaScript #22: Promise это обещание значения.', minutes: 1.5,
        code: 'const box = Promise.resolve({ id: "cat" });\n\nconsole.log(box.id);\nconsole.log((await box).id);', question: 'Что выведется?',
        choices: ['cat и cat', 'undefined и undefined', 'undefined и cat', 'Две ошибки'], correct: 2,
        explain: 'У самого Promise поля id нет. Значение появляется только после await.', notes: 'Голосование. Скажите: «запомните эту картинку, в теме 4 будет ровно такая ошибка».' },
      { self: 'Проект на React и Vite похож на набор продуктов: браузер получает рецепт (JavaScript) и готовит страницу сам.\n\nNext.js похож на кафе: страницу готовит сервер, а в браузер приходит готовая.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Вам приходит <em>готовая страница</em>', lead: 'Кто готовит: вы или кухня?', minutes: 2.5,
        notes: 'Без кода. На шаге 1 спросите: «что есть на столе, пока вы не начали готовить?» Ничего, только продукты. Так выглядит HTML от Vite. На шаге 2: «кто устал?» Кухня, а не вы: слабому телефону тоже легче. Вывод прочитайте вслух.' },

      // ── Тема 1. Сборка на сервере
      { self: 'Проверьте себя до объяснения: поиск открыл адрес вашего сайта на Vite и прочитал такой HTML. Что он узнал о музее?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Сборка на сервере',
        title: 'Что увидел <em>поиск</em>?', lead: 'Сайт на React и Vite, HTML с сервера.', minutes: 1.5, lang: 'html', file: 'index.html',
        code: '<body>\n  <div id="root"></div>\n  <script type="module"\n    src="/assets/index.js"></script>\n</body>', question: 'Что в этом HTML написано о музее мемов?',
        choices: ['Список всех мемов', 'Только заголовок', 'Правила музея', 'Ничего: текста нет'], correct: 3,
        explain: 'Текст появится, только когда браузер скачает и выполнит JavaScript. В самом HTML пусто.',
        notes: 'Голосование до объяснения. Честно скажите: Google умеет выполнять JavaScript, но делает это позже. Telegram и WhatsApp, когда показывают карточку ссылки, его не выполняют совсем.' },
      { self: 'Слева два ответа сервера на один и тот же адрес /rules.\n\nVite отдаёт пустую страницу и ссылку на JavaScript: текст нарисует браузер. Next.js выполняет компонент на сервере и отдаёт HTML, где текст уже есть.\n\nПосле этого в браузере включается React, и страница работает как обычно: ссылки переходят без перезагрузки, кнопки нажимаются.\n\nNext.js это фреймворк: готовый набор правил и программ вокруг React. В нём уже есть адреса, сервер и сборка.',
        id: 'ssr', focus: [[1, 5], [7, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Сборка на сервере', title: 'Страницу собирает <em>сервер</em>', lead: 'Один адрес /rules, два разных ответа.', minutes: 3, lang: 'html', file: 'ответ сервера',
        code: '<!-- Vite: пусто, рисует браузер -->\n<body>\n  <div id="root"></div>\n  <script src="/assets/index.js"></script>\n</body>\n\n<!-- Next.js: текст уже в HTML -->\n<body>\n  <h1>Правила музея</h1>\n  <p>Мемы руками не трогать.</p>\n</body>',
        items: [['Vite', 'Страницу рисует браузер.', 'client-side — на стороне браузера'], ['Next.js', 'Страницу рисует сервер.', 'server-side — на стороне сервера'], ['Кому нужно', 'Магазин, блог, афиша: их ищут.', 'SEO — видимость в поиске']],
        notes: 'Покажите вживую: правая кнопка, «Просмотр кода страницы» на любом сайте React из курса, потом на проекте Next.js. Спросите: «кабинет учителя с паролем нужно показывать поиску?» Нет, там хватит Vite. Next.js нужен не всегда.' },
      { self: 'Проверьте себя: в браузере выключили JavaScript и открыли страницу, которую собрал Next.js. Что на экране?', type: 'quiz', vote: true, tag: 'проверка', section: 'Сборка на сервере',
        title: 'Выключили <em>JavaScript</em>', lead: 'Страница /rules из музея мемов.', minutes: 1.5,
        code: '// app/rules/page.tsx\nexport default function Rules() {\n  return <h1>Правила музея</h1>;\n}', question: 'Что видно на странице Next.js без JavaScript?',
        choices: ['Заголовок на месте', 'Белый экран', 'Код компонента', 'Ошибка 500'], correct: 0,
        explain: 'Заголовок уже пришёл в HTML. Без JavaScript не заработают только кнопки и состояние.', notes: 'Голосование. Если есть минута, выключите JavaScript в DevTools: Ctrl+Shift+P, «Disable JavaScript», обновить страницу.' },

      // ── Тема 2. Папка это адрес
      { self: 'Проверьте себя до объяснения: в React Router страницу добавляли в двух местах. Сколько мест будет в Next.js?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Папки и адреса',
        title: 'Где <em>список адресов</em>?', lead: 'Новый файл, больше ничего не меняли.', minutes: 1.5,
        code: '// создали папку rules и в ней файл\n// app/rules/page.tsx\nexport default function Rules() {\n  return <h1>Правила музея</h1>;\n}', question: 'Что ещё нужно, чтобы заработал адрес /rules?',
        choices: ['Добавить Route в App.tsx', 'Ничего, адрес уже есть', 'Записать адрес в package.json', 'Перезапустить npm run dev'], correct: 1,
        explain: 'Next.js сам читает папки внутри app. Имя папки стало адресом.', notes: 'Голосование до объяснения. Создайте папку на экране и сразу откройте адрес.' },
      { self: 'Все страницы лежат в папке app. Имя папки это кусок адреса: папка rules даёт адрес /rules.\n\nСтраницей папку делает файл page.tsx. Имя файла всегда такое, менять его нельзя. Функцию экспортируют через export default.\n\nДругие файлы в папке app адреса не получают: рядом спокойно лежат data.ts и компоненты.\n\nТри команды: npm run dev для разработки, npm run build собирает сайт, npm start запускает собранный.',
        id: 'pages', focus: [[1, 4], [6, 10], [11, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Папки и адреса', title: 'Папка это <em>адрес</em>', lead: 'Страницей папку делает файл page.tsx.', minutes: 3, file: 'папка app',
        code: '// app/page.tsx                →  /\n// app/rules/page.tsx          →  /rules\n// app/memes/page.tsx          →  /memes\n// app/memes/new/page.tsx      →  /memes/new\n\n// без адреса, это просто файлы:\n// app/data.ts\n// app/Exhibit.tsx\n\n// app/rules/page.tsx\nexport default function Rules() {\n  return <h1>Правила музея</h1>;\n}',
        items: [['Папка', 'Имя папки стоит в адресе.', 'route — маршрут'], ['page.tsx', 'Имя файла всегда такое.', 'page — страница'], ['export default', 'Страница это одна функция.', 'component — компонент']],
        notes: 'Частая ошибка: назвать файл Rules.tsx или положить папку мимо app. Тогда по адресу 404. Второй вопрос класса: «а папка pages?» Это старый способ, в интернете много примеров с ним. Мы пишем только в app.' },
      { self: 'Посмотрите на путь к файлу и назовите адрес. Сначала ответьте сами, потом откройте карточку.', type: 'guess', demo: 'paths', tag: 'проверка', section: 'Папки и адреса', title: 'Файл и его <em>адрес</em>', lead: 'Назовите адрес и только потом открывайте карточку.', minutes: 2,
        notes: 'Карточки по очереди, ответ хором. Четвёртая самая коварная: папка есть, а страницы нет.' },

      // ── Тема 3. Рамка и ссылки
      { self: 'Проверьте себя до объяснения: в рамке layout забыли children. Что увидит человек на /rules?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Рамка и ссылки',
        title: 'Забыли <em>children</em>', lead: 'layout.tsx это рамка вокруг всех страниц.', minutes: 1.5,
        code: '// app/layout.tsx\nexport default function Layout() {\n  return (\n    <html lang="ru">\n      <body><header>Музей</header></body>\n    </html>\n  );\n}', question: 'Что на экране по адресу /rules?',
        choices: ['Только правила', 'Шапка и правила', 'Ошибка 404', 'Только шапка'], correct: 3,
        explain: 'Страница рисуется на месте children. Нет children, нет и страницы, хотя ошибки не будет.', notes: 'Голосование до объяснения. Вспомните Outlet из React #7: забыли Outlet, видна одна шапка. Здесь то же самое.' },
      { self: 'layout.tsx это рамка вокруг страниц. Главная рамка app/layout.tsx обязательна: только в ней стоят <html> и <body>.\n\nСтраница приходит в children, как в обычном компоненте React. Всё, что стоит рядом, видно на каждой странице.\n\nРамка бывает и у раздела: app/memes/layout.tsx увидят только адреса, которые начинаются с /memes.\n\nСсылка <Link> из next/link переходит без перезагрузки. Адрес пишут в href, как у обычной ссылки.',
        id: 'layout', focus: [[6, 8], [13, 13], [9, 12]], type: 'theory', tag: 'тема 3 из 5', section: 'Рамка и ссылки', title: 'Общая <em>рамка</em> и ссылки', lead: 'Шапку пишут один раз, страница меняется внутри.', minutes: 3, file: 'app/layout.tsx',
        code: 'import type { ReactNode } from "react";\nimport Link from "next/link";\n\ntype Props = { children: ReactNode };\n\nexport default function Layout({ children }: Props) {\n  return (\n    <html lang="ru"><body>\n      <header>\n        <Link href="/">Зал</Link>\n        <Link href="/rules">Правила</Link>\n      </header>\n      <main>{children}</main>\n    </body></html>\n  );\n}',
        items: [['Рамка', 'Одна на все страницы.', 'layout — рамка, каркас'], ['children', 'Сюда встаёт страница.', 'children — вложенное'], ['Link', 'Переход без перезагрузки.', 'href — адрес ссылки']],
        rules: { allow: ['code'], why: 'layout показан целиком: его пишут в каждом проекте' },
        notes: 'Кто помнит React Router, напишет to вместо href. TypeScript ответит: Property \'to\' does not exist. Покажите обычную <a>: страница моргает, потому что загружается заново.' },
      { self: 'Попробуйте сами: соберите рамку со ссылкой.', type: 'try', tag: 'пропуски', section: 'Рамка и ссылки', title: 'Соберите <em>рамку</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// ссылка «Мемы» на /memes\n// и страница под шапкой']], file: 'app/layout.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'export default function Layout({ ___ }: Props) {\n  return (\n    <html lang="ru"><body>\n      <___ href="/memes">Мемы</Link>\n      <main>{___}</main>\n    </body></html>\n  );\n}',
        answer: 'export default function Layout({ children }: Props) {\n  return (\n    <html lang="ru"><body>\n      <Link href="/memes">Мемы</Link>\n      <main>{children}</main>\n    </body></html>\n  );\n}',
        lines: [['{ children }', 'страница, которую передал Next.js.'], ['<Link href="/memes">', 'ссылка без перезагрузки.'], ['{children}', 'место, где страница появится.']],
        notes: 'Доп. вопрос: «сколько раз в проекте пишут <html>?» Один, в главной рамке.' },

      // ── Тема 4. Параметр адреса
      { self: 'Проверьте себя до объяснения: в музее 500 мемов, у каждого свой адрес. Сколько файлов page.tsx понадобится?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Параметр адреса',
        title: 'Сколько <em>файлов</em>?', lead: 'У каждого мема своя страница.', minutes: 1.5,
        code: '// /memes/cat\n// /memes/capybara\n// /memes/deadline\n// … ещё 497 адресов', question: 'Сколько файлов page.tsx нужно для 500 мемов?',
        choices: ['500, по одному на мем', 'Ни одного', 'Один на все мемы', 'Два: чётные и нечётные'], correct: 2,
        explain: 'Страница одна, меняются только данные. Слово из адреса подскажет, какой мем показать.', notes: 'Голосование до объяснения. В React Router это был path="memes/:id".' },
      { self: 'Папка в квадратных скобках подходит под любое слово. Имя в скобках вы придумываете сами: под этим именем слово лежит в params.\n\nparams это Promise, поэтому страница async, а перед params стоит await. В старых примерах из интернета await нет: в Next.js 16 такой код уже не работает.\n\nЗначение всегда строка. Дальше обычный find по данным, как в React.',
        id: 'params', focus: [[1, 1], [4, 4], [6, 9]], type: 'theory', tag: 'тема 4 из 5', section: 'Параметр адреса', title: 'Папка <em>[id]</em>: одна страница на всех', lead: 'Слово из адреса приходит в params.', minutes: 3, file: 'app/memes/[id]/page.tsx',
        code: '// папка называется прямо так: [id]\nimport { memes } from "../../data";\n\ntype Props = { params: Promise<{ id: string }> };\n\nexport default async function Meme({ params }: Props) {\n  const { id } = await params;      // "cat"\n  const meme = memes.find((m) => m.id === id);\n  return <h1>{meme?.title}</h1>;\n}',
        items: [['[id]', 'Подходит под любое слово.', 'dynamic route — адрес с параметром'], ['params', 'Слово из адреса, строка.', 'params — параметры'], ['await', 'Без него id не достать.', 'Promise — обещание значения']],
        notes: 'Откройте /memes/cat, потом поменяйте слово прямо в адресной строке. Слова сейчас нет в данных: на странице пусто, код ответа 200. Это проблема, её решает тема 5.' },
      { self: 'Проверьте себя: TypeScript подчеркнул id. Что исправить?', type: 'quiz', vote: true, tag: 'проверка', section: 'Параметр адреса', title: 'Где <em>ошибка</em>?', lead: 'Адрес /tours/ala-kul, а на странице пусто.', minutes: 2,
        code: 'type Props = { params: Promise<{ id: string }> };\n\nexport default async function Tour({ params }: Props) {\n  const { id } = params;\n  // Property \'id\' does not exist on type\n  // \'Promise<{ id: string; }>\'\n}', question: 'Что исправить?',
        choices: ['Переименовать папку', 'Написать await перед params', 'Убрать слово async', 'Обернуть id в Number()'], correct: 1,
        explain: 'params это Promise, а у Promise нет поля id. await достаёт из него объект.', notes: 'Голосование. Это та же ошибка, что на разминке. Сообщение настоящее, переведите его вместе: «у обещания нет поля id».' },

      // ── Тема 5. 404 и вкладка
      { self: 'Проверьте себя до объяснения: мема ufo в музее нет. Каким кодом должен ответить сервер на /memes/ufo?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Записи нет',
        title: 'Какой <em>код ответа</em>?', lead: 'Такого мема в данных нет.', minutes: 1.5,
        code: 'const meme = memes.find((m) => m.id === "ufo");\nconsole.log(meme);   // undefined', question: 'Чем ответить на /memes/ufo?',
        choices: ['404: такого нет', '200: всё хорошо', '500: сервер сломан', '201: создано'], correct: 0,
        explain: 'Код читают программы. Ответ 200 говорит поиску, что страница настоящая, и пустая попадёт в выдачу.', notes: 'Голосование до объяснения. Коды ответов помнят по Node.js и NestJS.' },
      { self: 'notFound() из next/navigation останавливает страницу: код ниже не выполнится. Сервер отвечает кодом 404, а человек видит файл not-found.tsx.\n\nТекст страницы 404 пишут в app/not-found.tsx. Его же увидят на любом адресе, которого нет.\n\nНазвание на вкладке задают двумя способами. Постоянное: export const metadata. Зависит от адреса: функция generateMetadata, она получает те же params. Это название показывает и поиск.',
        id: 'missing', focus: [[5, 7], [2, 2], [10, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Записи нет', title: '<em>404</em> и название вкладки', lead: 'notFound останавливает страницу, metadata называет её.', minutes: 3, file: 'app/memes/[id]/page.tsx',
        code: '// app/rules/page.tsx: название одно\nexport const metadata = { title: "Правила" };\n\n// app/memes/[id]/page.tsx\nimport { notFound } from "next/navigation";\n// внутри страницы, сразу после find:\nif (!meme) notFound();\n// ниже этой строки meme точно есть\n\n// название зависит от адреса\nexport async function generateMetadata({ params }: Props) {\n  const { id } = await params;\n  return { title: memes.find((m) => m.id === id)?.title };\n}',
        items: [['notFound()', 'Код 404, страница not-found.tsx.', 'not found — не найдено'], ['metadata', 'Название всегда одно.', 'metadata — сведения о странице'], ['generateMetadata', 'Название зависит от адреса.', 'generate — создать']],
        notes: 'Имена metadata и generateMetadata менять нельзя: Next.js ищет их по имени. Покажите терминал: у /memes/ufo код 404. Если спросят про «Просмотр кода страницы»: у notFound() внутри страницы текст дорисовывает браузер, а код 404 и запрет для поиска приходят сразу.' },
      { self: 'Попробуйте сами: пусть несуществующий маршрут отвечает 404, а у вкладки будет название.', type: 'try', tag: 'пропуски', section: 'Записи нет', title: 'Маршрута <em>нет</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// /tours/mars: код 404\n// вкладка /tours: «Маршруты»']], file: 'page.tsx', task: 'Что вписать вместо каждого ___?',
        how: '// app/tours/page.tsx\nexport const ___ = { title: "Маршруты" };\n\n// app/tours/[id]/page.tsx\nconst { id } = ___ params;\nconst tour = tours.find((t) => t.id === id);\nif (!tour) ___();',
        answer: '// app/tours/page.tsx\nexport const metadata = { title: "Маршруты" };\n\n// app/tours/[id]/page.tsx\nconst { id } = await params;\nconst tour = tours.find((t) => t.id === id);\nif (!tour) notFound();',
        lines: [['metadata', 'имя, которое ищет Next.js.'], ['await params', 'достаёт id из Promise.'], ['notFound()', 'код 404 и своя страница.']], notes: 'Это код практики: шаги 4, 5 и 6. Кто запомнил, сделает быстрее.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки первых страниц на Next.js.', minutes: 2, optional: true, notes: 'Если осталось время. Каждую можно показать вживую: сайт перерисуется сам после сохранения.' },

      { type: 'type', project: 'Музей мемов', tag: 'проект урока', section: 'Практика', title: 'Сайт <em>«Музей мемов»</em>', lead: 'Каждая картина получит свою страницу и адрес.', minutes: 16,
        self: 'После каждого шага видно, что ответил настоящий сервер на пять адресов. Это запись: в браузере Next.js не запускается. Скачайте готовый проект, сделайте npm install и npm run dev: музей откроется с картинами и ссылками.',
        notes: 'Каждый шаг начинайте со слов «что делает» и «зачем», потом «Старт»: печатают все вместе, на доске видно ход каждого. Ждать всех не нужно: кто не успел, у того шаг допишется сам.\n\nПосле шага 4 спросите: «/memes/ufo ответил 200. Что в этом плохого?» Поиск запомнит пустую страницу. Шаг 5 это исправит.\n\nПокажите на своём экране готовый музей: npm run dev в скачанной папке.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте, откройте папку в VS Code. Один раз npm install, потом npm run dev. Сайт на http://localhost:3000. Страниц ещё нет, поэтому сначала там 404.\n\nСохранили файл: страница обновится сама.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сайт турклуба</em>', lead: 'В классе шаги 1–4: страницы, шапка, страница маршрута. Остальное доделайте дома.', minutes: 22,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу. В классе шаги 1–4, кто успел раньше, берёт 5 и 6. Чаще всего застревают на имени папки [id]: скобки пишут прямо в имени. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: приют для котов. У раздела своя рамка со списком котов, и она остаётся на месте, даже когда кота уже забрали.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>приют для котов</em>',
        lead: 'Рамка раздела: список слева виден на всех его страницах.', minutes: 10, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Файл назвали по-своему', problem: 'Создали страницу контактов, а по адресу /contacts пишет 404.', ask: 'Какой файл ищет Next.js?', bad: '// app/contacts/Contacts.tsx', good: '// app/contacts/page.tsx', why: 'Страницей становится только файл page.tsx. Остальные имена адреса не получают.' },
      { title: 'to вместо href', problem: 'TypeScript подчеркнул ссылку: Property \'to\' does not exist.', ask: 'Из какой библиотеки это имя?', bad: 'import Link from "next/link";\n<Link to="/menu">Меню</Link>', good: 'import Link from "next/link";\n<Link href="/menu">Меню</Link>', why: 'to было в React Router. У ссылки Next.js адрес стоит в href.' },
      { title: 'Пустая страница', problem: 'Открыли /menu/sushi: белая страница, код 200.', ask: 'Что вернул find?', bad: 'const pizza = pizzas.find((p) => p.id === id);\nreturn <h1>{pizza?.title}</h1>;', good: 'const pizza = pizzas.find((p) => p.id === id);\nif (!pizza) notFound();\nreturn <h1>{pizza.title}</h1>;', why: 'find вернул undefined. notFound() отвечает кодом 404 и показывает свою страницу.' },
    ],

    practice: {
      joint: {
        title: 'Сайт турклуба', files: 'TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз: <b>npm install</b> (пару минут)', '<b>npm run dev</b>, потом откройте <b>localhost:3000</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [['Главная', 'page.tsx', 'адрес /'], ['Список', 'tours/page.tsx', 'map и Link'], ['Шапка', 'layout.tsx', 'children'], ['Маршрут', '[id]/page.tsx', 'await params'], ['404', 'notFound()', 'not-found.tsx'], ['Вкладка', 'generateMetadata', 'title']],
      },
      solo: {
        title: 'Приют для котов', files: 'TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз: <b>npm install</b>, потом <b>npm run dev</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [['Рамка раздела', 'cats/layout.tsx', 'без html и body'], ['Страница кота', '[name]/page.tsx', 'params.name'], ['Кот уже дома', 'not-found.tsx', 'внутри рамки'], ['Соседи', 'findIndex', 'остаток %']],
      },
    },

    glossary: [
      ['Фреймворк', 'framework', '«фреймворк»', 'Next.js'],
      ['Сборка на сервере', 'server-side rendering', '«эс-эс-ар»', 'HTML с текстом'],
      ['Страница', 'page', '«пэйдж»', 'page.tsx'],
      ['Рамка', 'layout', '«лэйаут»', 'layout.tsx'],
      ['Маршрут', 'route', '«роут»', 'app/rules'],
      ['Адрес с параметром', 'dynamic route', '«динамический роут»', 'app/memes/[id]'],
      ['Параметры адреса', 'params', '«парамс»', 'await params'],
      ['Сведения о странице', 'metadata', '«метадата»', 'title'],
      ['Не найдено', 'not found', '«нот фаунд»', 'notFound()'],
      ['Видимость в поиске', 'SEO', '«сео»', 'текст в HTML'],
    ],

    summary: [
      ['Сборка на сервере', 'SSR', ['Vite присылает пустую страницу и JavaScript.', 'Next.js присылает HTML, где текст уже есть.', 'Нужно сайтам, которые ищут и которыми делятся.']],
      ['Папки и адреса', 'routes', ['`app/rules/page.tsx` это адрес `/rules`.', 'Файл страницы всегда `page.tsx`, с `export default`.', 'Другие файлы в `app` адреса не получают.']],
      ['Рамка и ссылки', 'layout', ['`app/layout.tsx`: html, body, шапка и `{children}`.', '`<Link href="/rules">` из `next/link`.', 'Рамка раздела: `app/memes/layout.tsx`.']],
      ['Параметр адреса', 'params', ['Папка `app/memes/[id]`.', '`type Props = { params: Promise<{ id: string }> }`.', '`const { id } = await params`, это строка.']],
      ['404 и вкладка', 'metadata', ['`if (!meme) notFound()`: код 404.', 'Текст страницы 404 в `app/not-found.tsx`.', '`export const metadata` или `generateMetadata`.']],
      ['Команды', 'npm', ['`npm run dev`: разработка, localhost:3000.', '`npm run build`: собрать и проверить типы.', '`npm start`: запустить собранный сайт.']],
    ],
    exceptions: [
      'Страницей становится только `page.tsx`. Rules.tsx или index.tsx дадут 404.',
      'Папка без `page.tsx` не страница: есть /winter/day, но /winter отвечает 404.',
      'params это Promise. Без await id не достать, в старых примерах из интернета await нет.',
      'Значение из адреса всегда строка: для числа нужен Number(id).',
      'У Link адрес в `href`, а не в `to`.',
      '`<html>` и `<body>` пишут один раз, в app/layout.tsx.',
      'Без `{children}` в рамке страница не видна, и ошибки об этом нет.',
      'Имена metadata и generateMetadata менять нельзя.',
      'Папка pages это старый способ. Мы пишем в app.',
    ],
  };
})();
