/* Next.js #3. Формы и свой API (урок по выбору группы, 02.01.2027).
   Порядок слайдов docs/STANDARD.md §2.6.0. Версия Next.js 16.5.3, React 19. Код слайдов собран и запущен, коды ответов, тексты ошибок
   и «что видит браузер» взяты из запуска. Данные проверяем руками: zod в сборке курса для Next.js нет. Проект project/: вывод записан. */
(() => {
  window.LESSON = {
    track: 'plus', n: 11, no: 3, tech: 'Next.js', title: 'Формы и свой API', standard: 2,
    methods: ['route.ts', 'Response.json', '"use server"', 'revalidatePath', 'useActionState', 'process.env'],
    materials: {
      joint: { title: 'Практика: запись в барбершоп', files: ['TASK.ts', 'requests.http', 'app/layout.tsx', 'app/store.ts', 'package.json'] },
      solo: { title: 'Дополнительно: пицца или бургер', files: ['TASK.ts', 'app/layout.tsx', 'app/store.ts', 'package.json'] },
      homework: { title: 'Домашнее задание: ремонт телефонов', files: ['TASK.ts', 'requests.http', 'app/layout.tsx', 'app/store.ts', 'package.json'] },
    },
    platform: {
      homework: `«Ремонт телефонов»

Мастерская принимает заявки на сайте. Клиент описывает поломку, мастер отмечает готовые телефоны секретным кодом.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install, потом npm run dev. Сайт на http://localhost:3000.
3. ТЗ в файле TASK.ts. API проверяйте файлом requests.http: расширение VS Code REST Client, кнопка Send Request.
4. Заявки лежат в файле orders.json. Удалите его, чтобы начать с чистого листа.
5. Проверка типов: npm run check, ошибок быть не должно.

Что нужно сделать (7 шагов):
• список заявок в JSON;
• новая заявка через API: код 201 или 400 с причинами;
• форма на сайте;
• причина ошибки под каждым полем, текст не пропадает;
• кнопка «Готово»;
• код мастера из настроек сервера;
• телефон мастерской из настроек, видный в браузере.
Бонус: одна заявка по номеру.

Файл .env.local не сдавайте и никому не отправляйте: в нём секретный код.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        ['Сделать свой API в проекте Next.js', 'route', 'Файл `route.ts`: функции `GET` и `POST` отвечают через `Response.json`'],
        ['Проверить на сервере всё, что прислали', 'check', 'Плохие данные получают код 400 и понятную причину'],
        ['Отправить форму серверному действию', 'action', '`"use server"` и `<form action={…}>`, потом `revalidatePath`'],
        ['Показать причину ошибки в форме', 'state', '`useActionState` хранит ответ действия и знает, идёт ли отправка'],
        ['Спрятать секрет от браузера', 'env', 'В браузер попадает только то, что начинается с `NEXT_PUBLIC_`'],
      ],
    },
    end: { next: 'следующая тема по выбору вашей группы.' },

    scene: { main: { steps: [
      { art: 'form', label: 'Заполненный бланк', title: 'БЛАНК', rows: [['Имя', 'Айбек'], ['Телефон', '12']], say: 'Человек заполнил бланк и отдал в окошко. Писать он мог что угодно, даже телефон из двух цифр.' },
      { art: 'form', label: 'Проверка', title: 'БЛАНК', rows: [['Имя', 'Айбек ✓'], ['Телефон', '12']], bad: 2, say: 'Сотрудник проверяет каждое поле. Бланк с ошибкой он возвращает и показывает, что исправить.' },
      { art: 'ledger', label: 'Запись в журнале', title: 'ЖУРНАЛ', head: ['№', 'Имя', 'Телефон'], rows: [['1', 'Эрлан', '0555…'], ['2', 'Айбек', '0700…']], mark: 2, say: 'Верный бланк сотрудник сам вносит в журнал. Посетителя к журналу не пускают.' },
      { art: 'sign', label: 'Код от сейфа', closed: true, text: 'СЕКРЕТ', say: 'Код от сейфа знают только сотрудники. Телефон справочной, наоборот, висит на двери для всех.' },
    ], sum: 'Сервер принимает форму, проверяет, записывает и хранит секреты.', term: 'server action — серверное действие' } },

    guess: {
      // ответы проверены запуском: код страницы в браузере и файлы .next/static
      secret: {
        prompt: 'что видит браузер?', cols: 2, file: '.env.local',
        items: [
          ['// NEXT_PUBLIC_PHONE=0555 123 456\n// код в файле с "use client"\nprocess.env.NEXT_PUBLIC_PHONE', '0555 123 456', 'string', 'Что в браузере?', 'Имя начинается с `NEXT_PUBLIC_`: значение видно всем.'],
          ['// ADMIN_CODE=britva-2027\n// код в файле с "use client"\nprocess.env.ADMIN_CODE', 'undefined', 'undefined', 'Что в браузере?', 'Без приставки Next.js значение в браузер не отдаёт.'],
          ['// ADMIN_CODE=britva-2027\n// app/page.tsx, сервер\n<p>{process.env.ADMIN_CODE}</p>', 'britva-2027', 'string', 'Что в браузере?', 'Секрет сами напечатали на странице. Тут Next.js не поможет.'],
          ['// NEXT_PUBLIC_DB_PASSWORD=…\n// код в файле с "use client"\nprocess.env.NEXT_PUBLIC_DB_PASSWORD', 'пароль', 'string', 'Что в браузере?', 'Приставка отдала пароль всем. Секреты так не называют.'],
        ],
      },
    },

    slides: [
      { self: 'Сегодня третий урок Next.js. Один проект сможет всё: показать страницу, принять форму и ответить приложению по API.\n\nСтавить ничего нового не нужно. Для запросов к API пригодится расширение VS Code REST Client, оно знакомо по Node.js.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Новых программ не нужно. Проверьте, что у всех стоит расширение REST Client: им проверяем API. npm install запустите в начале урока, пусть идёт фоном.' },
      { self: 'Разминка по React: так форма отправлялась раньше. Вспомните, зачем нужна первая строка функции.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>форму</em>', lead: 'React: форму отправляет наш код.', minutes: 1.5,
        code: 'async function save(e: FormEvent) {\n  e.preventDefault();\n  await fetch("/api/reviews", {\n    method: "POST",\n    body: JSON.stringify({ text }),\n  });\n}', question: 'Что будет без preventDefault?',
        choices: ['Отправятся два запроса', 'Ничего не изменится', 'Страница перезагрузится', 'Поле очистится'], correct: 2,
        explain: 'Браузер сам отправит форму и откроет страницу заново. Сегодня форма заработает вообще без этой функции.', notes: 'Голосование. Спросите: «сколько строк здесь про отзыв?» Одна. Остальное доставка.' },
      { self: 'Разминка по Node.js: какой код отвечает сервер, когда создал новую запись?',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>коды</em>', lead: 'Сервер записал новый отзыв.', minutes: 1.5,
        code: 'POST /api/reviews\n\n{ "text": "Вкусный плов" }', lang: 'conf', question: 'Какой код лучше всего подходит?',
        choices: ['201', '400', '404', '500'], correct: 0,
        explain: '201 значит «создано». 400: прислали не то. 404: не нашли. 500: сломался сервер.', notes: 'Голосование. Запишите четыре кода на доске: они пригодятся весь урок.' },
      { self: 'Форма на сайте похожа на бланк, который отдают в окошко: его проверяют, возвращают с пометкой или вносят в журнал.\n\nСотрудник в окошке это наш сервер. Он не верит бланку на слово и не показывает посетителям код от сейфа.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Форма это <em>бланк в окошко</em>', lead: 'Кто проверяет и кто записывает?', minutes: 2.5,
        notes: 'Без кода. После шага 2 спросите: «почему нельзя просто написать на бланке «пишите правильно»?» Всегда найдётся тот, кто не прочитал. После шага 4: «что на сайте похоже на код от сейфа?» Пароль от базы, ключ оплаты.' },

      // ── Тема 1. route.ts
      { self: 'Проверьте себя до объяснения: страница живёт в файле page.tsx. А где жить адресу, который отдаёт не страницу, а данные?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Свой API',
        title: 'Адрес для <em>данных</em>', lead: 'Нужен адрес /api/reviews со списком отзывов.', minutes: 1.5,
        code: '// app/rules/page.tsx       → страница /rules\n// app/api/reviews/???      → JSON /api/reviews', question: 'Как, по-вашему, называется файл?',
        choices: ['page.tsx', 'reviews.json', 'route.ts', 'server.js'], correct: 2,
        explain: 'page это страница для человека, route это ответ для программы. Папки дают адрес и там, и там.', notes: 'Голосование до объяснения.' },
      { self: 'Файл route.ts превращает папку в адрес API. Отдельный сервер на Express или NestJS для этого не нужен.\n\nФункция называется как метод запроса: GET, POST, DELETE. Её экспортируют по имени, без default. Метода нет: Next.js сам ответит кодом 405.\n\nТело запроса читают через await request.json(), ответ собирает Response.json. Код ответа ставят вторым аргументом.\n\nВ одной папке не бывает page.tsx и route.ts вместе: у адреса один хозяин.',
        id: 'route', focus: [[1, 4], [6, 8], [9, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Свой API', title: 'Свой API в файле <em>route.ts</em>', lead: 'Функция называется как метод запроса.', minutes: 3, file: 'app/api/reviews/route.ts',
        code: '// адрес /api/reviews\nexport async function GET() {\n  return Response.json(await readReviews());\n}\n\nexport async function POST(request: Request) {\n  const { text } = await request.json();\n  // здесь будет проверка\n  const review = await addReview(text);\n  return Response.json(review, { status: 201 });\n}',
        items: [['GET', 'Отдаёт данные.', 'route handler — обработчик адреса'], ['request.json()', 'Читает тело запроса.', 'request — запрос'], ['status', 'Код ответа.', 'response — ответ']],
        notes: 'readReviews и addReview это обычные функции проекта, в них может стоять Prisma. Спросите: «кому нужен такой адрес, если страница берёт данные сама?» Приложению на телефоне, другому сайту, кассе. Если прислать не JSON, request.json() упадёт и сервер ответит 500.' },
      { self: 'Попробуйте сами: соберите API для записи в барбершоп.', type: 'try', tag: 'пропуски', section: 'Свой API', title: 'API для <em>записи</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET: все записи\n// POST: создать, код 201']], file: 'app/api/bookings/route.ts', task: 'Что вписать вместо каждого ___?',
        how: 'export async function ___() {\n  return Response.json(await readBookings());\n}\n\nexport async function POST(request: Request) {\n  const { name, time } = await request.___();\n  await addBooking(name, time);\n  return Response.json({ name, time }, { status: ___ });\n}',
        answer: 'export async function GET() {\n  return Response.json(await readBookings());\n}\n\nexport async function POST(request: Request) {\n  const { name, time } = await request.json();\n  await addBooking(name, time);\n  return Response.json({ name, time }, { status: 201 });\n}',
        lines: [['GET', 'имя метода большими буквами.'], ['request.json()', 'тело запроса в объект.'], ['201', 'запись создана.']], notes: 'Это шаги 1 и 2 практики.' },

      // ── Тема 2. Проверка
      { self: 'Проверьте себя до объяснения: в поле формы стоит required. Может ли на сервер прийти пустой текст?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Плохие данные',
        title: 'Хватит ли <em>required</em>?', lead: 'Браузер не отправит пустое поле.', minutes: 1.5, lang: 'html', file: 'страница',
        code: '<input name="text" required>\n<button>Отправить</button>', question: 'Может ли на сервер прийти пустой текст?',
        choices: ['Нет, браузер не пустит', 'Да, запрос можно послать мимо формы', 'Нет, Next.js проверит сам', 'Только с телефона'], correct: 1,
        explain: 'Запрос можно отправить из REST Client или другой программы. required помогает человеку, но сервер не защищает.', notes: 'Голосование до объяснения. Покажите вживую: пустой text из requests.http.' },
      { self: 'Сервер проверяет всё, что прислали: это правило одинаково для API и для форм.\n\nСначала тип: вместо текста могло прийти число, и тогда trim упадёт. Потом смысл: длина, список разрешённых значений, свободно ли время.\n\nПлохие данные это код 400 и причина словами. Правила держим в одном файле: их вызовут и API, и форма.\n\nТип unknown значит «неизвестно что»: TypeScript не даст забыть проверку. Для больших форм есть библиотеки вроде zod, она знакома по Node.js. Здесь правил два, хватит if.',
        id: 'check', focus: [[2, 3], [4, 4], [8, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Плохие данные', title: 'Сервер <em>проверяет</em> всё', lead: 'Правила в одном файле: для API и для формы.', minutes: 2.5, file: 'app/rules.ts',
        code: '// app/rules.ts: пустая строка значит «годится»\nexport function check(text: unknown) {\n  if (typeof text !== "string") return "Отзыв пишут словами";\n  if (text.trim().length < 5) return "Слишком короткий отзыв";\n  return "";\n}\n\n// route.ts, в POST до записи\nconst error = check(text);\nif (error)\n  return Response.json({ error }, { status: 400 });',
        items: [['Тип', 'Вдруг пришло число.', 'unknown — неизвестно что'], ['Смысл', 'Длина, список, занято ли.', 'validation — проверка данных'], ['400', 'Причина словами.', 'bad request — плохой запрос']],
        notes: 'Уберите typeof и пошлите { "text": 5 }: сервер ответит 500, text.trim is not a function. С проверкой 400 и понятная причина.' },
      { self: 'Проверьте себя: на сервер пришла такая заявка. Каким кодом ответить?', type: 'quiz', vote: true, tag: 'проверка', section: 'Плохие данные', title: 'Какой <em>код</em>?', lead: 'Отзыв короче пяти букв.', minutes: 1.5, lang: 'conf', file: 'requests.http',
        code: 'POST http://localhost:3000/api/reviews\nContent-Type: application/json\n\n{ "text": "ок" }', question: 'Чем ответит сервер?',
        choices: ['201 и новый отзыв', '500 без объяснений', '404: адреса нет', '400 и причина'], correct: 3,
        explain: 'Адрес есть, сервер цел, но данные не годятся: это 400. Причина поможет исправить запрос.', notes: 'Голосование. Спросите, чем плох ответ 200 с текстом «ошибка»: программа решит, что всё записано.' },

      // ── Тема 3. Серверное действие
      { self: 'Проверьте себя до объяснения: в форму передали функцию. Где она выполнится?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Форма без fetch',
        title: 'Функция в <em>action</em>', lead: 'Ни fetch, ни onSubmit в коде нет.', minutes: 1.5,
        code: '"use server";\n\nexport async function send(form: FormData) {\n  await addReview(String(form.get("text")));\n}\n\n// <form action={send}>', question: 'Где выполнится send?',
        choices: ['На сервере', 'В браузере', 'В базе данных', 'Нигде: нет fetch'], correct: 0,
        explain: '"use server" говорит: функция живёт на сервере. Браузер только отправляет ей данные формы.', notes: 'Голосование до объяснения. Напомните прошлый урок: "use client" это для браузера, тут наоборот.' },
      { self: 'Серверное действие это функция на сервере, которую вызывает форма. Запрос за нас отправляет Next.js.\n\nФайл начинается с "use server". Форма приходит как FormData, поле достают по имени: form.get("text").\n\nПосле записи вызывают revalidatePath("/"): копия страницы устарела, соберите новую. Без этой строки отзыв сохранится, а на экране его не будет.\n\nТакую функцию, как и API, можно вызвать мимо формы. Поэтому проверка внутри обязательна.',
        id: 'action', focus: [[1, 4], [5, 7], [10, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Форма без fetch', title: 'Форма вызывает <em>сервер</em>', lead: 'Серверное действие: без fetch, onSubmit и preventDefault.', minutes: 3, file: 'app/actions.ts',
        code: '"use server";\n\nexport async function send(form: FormData) {\n  const text = String(form.get("text"));\n  if (check(text)) return;\n  await addReview(text);\n  revalidatePath("/");\n}\n\n// app/page.tsx\n<form action={send}>\n  <input name="text" />\n  <button>Отправить</button>\n</form>',
        items: [['"use server"', 'Функция живёт на сервере.', 'server action — серверное действие'], ['revalidatePath', 'Обновить страницу.', 'path — путь, адрес'], ['action={send}', 'Форма зовёт функцию.', 'form data — данные формы']],
        notes: 'Импорты на слайде пропущены: revalidatePath из next/cache. Уберите revalidatePath, соберите сайт и отправьте отзыв: он в файле есть, на странице нет. Когда что брать: своя форма, значит действие; приложение или чужой сайт, значит route.ts.' },
      { self: 'Попробуйте сами: соберите действие, которое записывает в барбершоп.', type: 'try', tag: 'пропуски', section: 'Форма без fetch', title: 'Запись <em>из формы</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// <input name="name" />\n// после записи обновить\n// главную страницу']], file: 'app/actions.ts', task: 'Что вписать вместо каждого ___?',
        how: '"use ___";\n\nexport async function book(form: FormData) {\n  const name = String(form.___("name"));\n  await addBooking(name);\n  ___("/");\n}',
        answer: '"use server";\n\nexport async function book(form: FormData) {\n  const name = String(form.get("name"));\n  await addBooking(name);\n  revalidatePath("/");\n}',
        lines: [['"use server"', 'функция живёт на сервере.'], ['form.get("name")', 'значение поля по имени.'], ['revalidatePath("/")', 'главная соберётся заново.']], notes: 'Это шаг 3 практики. Спросите, чего здесь не хватает: проверки данных.' },

      // ── Тема 4. useActionState
      { self: 'Проверьте себя до объяснения: человек ввёл «ок» и нажал кнопку. Отзыв слишком короткий, действие молча вышло. Что он увидит?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Ошибка в форме',
        title: 'Форма <em>молчит</em>', lead: 'Человек написал «ок» и нажал «Отправить».', minutes: 1.5,
        code: 'export async function send(form: FormData) {\n  const text = String(form.get("text"));\n  if (check(text)) return;\n  // …\n}', question: 'Что он увидит?',
        choices: ['Причину под полем', 'Страницу 400', 'Свой отзыв в списке', 'Пустое поле и ни слова'], correct: 3,
        explain: 'Поле очистилось, отзыва нет, причины нет. Человек решит, что сайт сломан.', notes: 'Голосование до объяснения. Покажите вживую на практике после шага 3.' },
      { self: 'useActionState это хук React. Ему дают действие и начальное значение, он возвращает три вещи: последний ответ действия, функцию для формы и признак «идёт отправка».\n\nДействие теперь получает два аргумента: прошлое состояние и форму. То, что оно вернёт, попадёт в error.\n\nХук работает в браузере, поэтому форма переезжает в файл с "use client".\n\nПосле отправки React очищает поля. Чтобы текст не пропал, верните его из действия вместе с ошибкой и поставьте в defaultValue.',
        id: 'state', focus: [[5, 5], [7, 11], [14, 15]], type: 'theory', tag: 'тема 4 из 5', section: 'Ошибка в форме', title: 'Причина <em>под полем</em>', lead: 'useActionState хранит ответ действия.', minutes: 3, file: 'app/ReviewForm.tsx',
        code: '"use client";\nimport { useActionState } from "react";\n\nexport default function ReviewForm() {\n  const [error, action, busy] = useActionState(send, "");\n  return (\n    <form action={action}>\n      <input name="text" />\n      <button disabled={busy}>Отправить</button>\n      <p role="alert">{error}</p>\n    </form>\n  );\n}\n// actions.ts: send(old: string, form: FormData)\n// теперь возвращает текст ошибки или ""',
        rules: { allow: ['code'], why: 'форма показана целиком: её пишут в практике и дома' },
        items: [['Три значения', 'Ответ, функция, идёт ли отправка.', 'state — состояние'], ['В форме', 'Кнопка спит, причина видна.', 'pending — в ожидании'], ['old', 'Новый первый аргумент.', 'previous — прошлый']],
        notes: 'Самая частая ошибка: забыли первый аргумент old. Тогда form это прошлое состояние, и form.get is not a function. role="alert" нужен людям с программой чтения экрана: причину прочитают вслух.' },
      { self: 'Проверьте себя: после подключения useActionState форма упала. Почему?', type: 'quiz', vote: true, tag: 'проверка', section: 'Ошибка в форме', title: 'Форма <em>упала</em>', lead: 'form.get is not a function.', minutes: 1.5, file: 'app/actions.ts',
        code: '// const [error, action] = useActionState(send, "");\n\nexport async function send(form: FormData) {\n  const text = String(form.get("text"));\n}', question: 'Что исправить?',
        choices: ['Убрать String', 'Написать два аргумента: old и form', 'Поменять get на json', 'Добавить preventDefault'], correct: 1,
        explain: 'Первым аргументом теперь приходит прошлое состояние, форма идёт второй.', notes: 'Голосование. TypeScript подчеркнёт эту ошибку ещё до запуска, в строке с useActionState.' },

      // ── Тема 5. Настройки
      { self: 'Проверьте себя до объяснения: код администратора написали прямо в файле с "use client". Кто его увидит?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Секреты сервера',
        title: 'Код в <em>коде</em>', lead: 'Проверка кода прямо в браузере.', minutes: 1.5,
        code: '"use client";\n\nif (code === "britva-2027") {\n  clearDay();\n}', question: 'Кто может узнать код?',
        choices: ['Только администратор', 'Только сервер', 'Любой посетитель', 'Никто: код собран'], correct: 2,
        explain: 'Файл с "use client" уезжает в браузер целиком. Строку найдут в DevTools за минуту.', notes: 'Голосование до объяснения. Покажите на любом сайте: DevTools, Sources, поиск по всем файлам.' },
      { self: 'Секреты и настройки лежат в файле .env.local рядом с package.json. В Git он не попадает, у каждого компьютера свой.\n\nВ коде их читают через process.env. Обычная переменная видна только серверу: в браузере вместо неё undefined.\n\nПриставка NEXT_PUBLIC_ означает «можно всем»: значение вшивают в код для браузера при сборке. Так называют телефон или адрес сайта, но никогда пароль.\n\nСекрет можно выдать и самому: напечатать на странице или вернуть из API.',
        id: 'env', focus: [[1, 1], [2, 2], [4, 7]], type: 'theory', tag: 'тема 5 из 5', section: 'Секреты сервера', title: 'Что <em>видит</em> браузер', lead: 'Без приставки NEXT_PUBLIC_ настройку знает только сервер.', minutes: 2.5,
        code: [['.env.local', 'ADMIN_CODE=britva-2027\nNEXT_PUBLIC_PHONE=0555 123 456'], ['route.ts', '// DELETE: стереть все записи\nconst code = process.env.ADMIN_CODE;\nconst sent = request.headers.get("x-admin-code");\nif (!code || sent !== code)\n  return Response.json({}, { status: 401 });']],
        items: [['ADMIN_CODE', 'Знает только сервер.', 'environment — окружение'], ['NEXT_PUBLIC_', 'Видно всем в браузере.', 'public — открытый'], ['Проверка', 'Кода нет: тоже отказ.', 'unauthorized — нет доступа']],
        notes: 'Почему !code: если файл забыли создать, process.env.ADMIN_CODE равен undefined, и запрос без кода мог бы пройти. На настоящем сервере эти же переменные вписывают в настройках хостинга. Правка .env.local в npm run dev подхватывается сама, собранный сайт нужно пересобрать.' },
      { self: 'Посмотрите на настройку и место, где её читают. Что увидит браузер? Сначала ответьте сами, потом откройте карточку.', type: 'guess', demo: 'secret', tag: 'проверка', section: 'Секреты сервера', title: 'Увидит ли <em>браузер</em>?', lead: 'Ответьте и только потом открывайте карточку.', minutes: 2,
        notes: 'Карточки по очереди, ответ хором. Третья самая коварная: приставки нет, а секрет всё равно у всех.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с формами и API.', minutes: 2, optional: true, notes: 'Если осталось время. Первую покажите вживую: уберите revalidatePath в своём проекте.' },

      { type: 'type', project: 'Книга желаний', tag: 'проект урока', section: 'Практика', title: 'Сайт <em>«Книга желаний»</em>', lead: 'Записать мечту можно из формы и из приложения.', minutes: 16,
        self: 'После каждого шага видно, что ответил настоящий сервер: сначала на запросы к API, внизу на форму. Это запись: в браузере Next.js не запускается. Скачайте готовый проект, сделайте npm install и npm run dev: там можно загадать своё желание.',
        notes: 'Каждый шаг начинайте со слов «что делает» и «зачем», потом «Старт»: печатают все вместе, на доске видно ход каждого. Ждать всех не нужно: кто не успел, у того шаг допишется сам.\n\nПосле шага 2 спросите: «почему «я» записалось?» Проверки ещё нет. После шага 4: «откуда на странице желание про среду?» Его прислали через API, а показал его revalidatePath.\n\nПокажите на своём экране готовую книгу: npm run dev в скачанной папке.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте, откройте папку в VS Code. Один раз npm install, потом npm run dev. Сайт на http://localhost:3000, сначала там 404.\n\nAPI проверяйте файлом requests.http: расширение REST Client, кнопка Send Request над запросом.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>запись в барбершоп</em>', lead: 'В классе шаги 1–4: API, проверка, форма, причина ошибки. Остальное доделайте дома.', minutes: 22,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу. В классе шаги 1–4, кто успел раньше, берёт 5 и 6. Чаще всего застревают на шаге 4: забывают первый аргумент old. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: голосование, которое работает даже без JavaScript в браузере. Кнопки это обычные формы, считает сервер.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>пицца или бургер</em>',
        lead: 'Одно действие на две кнопки и заголовок из настроек.', minutes: 10, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Отзыв есть, а его не видно', problem: 'Форма отправилась, в файле отзыв появился. На готовом сайте список прежний даже после обновления.', ask: 'Какую страницу раздаёт Next.js?', bad: 'await addReview(text);', good: 'await addReview(text);\nrevalidatePath("/");', why: 'Страница собрана заранее, все получают копию. revalidatePath просит собрать её заново.' },
      { title: 'export default в route.ts', problem: 'Открыли /api/reviews, сервер отвечает 405.', ask: 'Как Next.js узнаёт, какая функция отвечает на GET?', bad: 'export default async function reviews() {\n  return Response.json(await readReviews());\n}', good: 'export async function GET() {\n  return Response.json(await readReviews());\n}', why: 'Имя функции это метод запроса. Без GET сервер отвечает 405: такого метода нет.' },
      { title: 'Пароль с приставкой', problem: 'Код админа не читался в браузере, и к имени дописали NEXT_PUBLIC_. Заработало.', ask: 'Кто теперь знает код?', bad: 'NEXT_PUBLIC_ADMIN_CODE=britva-2027', good: 'ADMIN_CODE=britva-2027', why: 'С приставкой код лежит в файлах сайта у каждого посетителя. Секрет сверяет сервер: в действии или в route.ts.' },
    ],

    practice: {
      joint: {
        title: 'Запись в барбершоп', files: 'TASK.ts',
        flow: ['Скачайте задание, откройте в <b>VS Code</b>, один раз <b>npm install</b>', '<b>npm run dev</b>, потом откройте <b>localhost:3000</b>', 'API проверяйте в <b>requests.http</b>: Send Request', 'Шаг ТЗ → код → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [['Список', 'GET', 'route.ts'], ['Запись', 'POST', '201 или 400'], ['Форма', '"use server"', 'revalidatePath'], ['Причина', 'useActionState', 'под кнопкой'], ['Ждём', 'disabled', 'busy'], ['Очистить', 'process.env', 'код 401']],
      },
      solo: {
        title: 'Пицца или бургер', files: 'TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз: <b>npm install</b>, потом <b>npm run dev</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [['Голос', 'type="hidden"', 'одно действие'], ['Проценты', 'Math.round', 'полоска'], ['Заголовок', 'NEXT_PUBLIC_', '.env.local']],
      },
    },

    glossary: [
      ['Форма', 'form', '«форм»', '<form action={send}>'],
      ['Обработчик адреса', 'route handler', '«роут хэндлер»', 'route.ts'],
      ['Запрос', 'request', '«реквест»', 'await request.json()'],
      ['Ответ', 'response', '«респонс»', 'Response.json(data)'],
      ['Серверное действие', 'server action', '«сервер экшен»', '"use server"'],
      ['Данные формы', 'form data', '«форм дата»', 'form.get("text")'],
      ['Проверка данных', 'validation', '«валидейшн»', 'check(text)'],
      ['Собрать страницу заново', 'revalidate path', '«ревалидейт паф»', 'revalidatePath("/")'],
      ['Состояние действия', 'action state', '«экшен стейт»', 'useActionState(send, "")'],
      ['Переменные окружения', 'environment variables', '«энвайронмент»', 'process.env.ADMIN_CODE'],
    ],

    summary: [
      ['Свой API', 'route.ts', ['`app/api/reviews/route.ts` это адрес `/api/reviews`.', 'Функции `GET`, `POST`, `DELETE`, без `default`.', '`await request.json()` и `Response.json(data, { status: 201 })`.']],
      ['Проверка данных', 'validation', ['Сервер проверяет всё: форму можно обойти.', 'Сначала `typeof`, потом длина и смысл.', 'Не годится: код 400 и причина словами.']],
      ['Форма без fetch', 'server action', ['Файл начинается с `"use server"`.', '`<form action={send}>`, поле через `form.get("text")`.', 'После записи `revalidatePath("/")`.']],
      ['Ошибка в форме', 'useActionState', ['`const [error, action, busy] = useActionState(send, "")`.', 'Действие получает `(old, form)` и возвращает ответ.', 'Файл формы с `"use client"`.']],
      ['Секреты сервера', '.env.local', ['`process.env.ADMIN_CODE` знает только сервер.', '`NEXT_PUBLIC_` видно всем в браузере.', 'Файл .env.local в Git не кладут.']],
    ],
    exceptions: [
      'page.tsx и route.ts в одной папке не живут: у адреса один хозяин.',
      'Метода нет в route.ts: сервер ответит кодом 405.',
      'Если прислать не JSON, request.json() упадёт и ответом будет код 500.',
      'Серверное действие можно вызвать мимо формы: проверка внутри обязательна.',
      'С useActionState форма приходит вторым аргументом, первым идёт прошлое состояние.',
      'После отправки React очищает поля. Текст возвращают из действия и ставят в defaultValue.',
      'Скрытое поле формы видно в DevTools и легко меняется: ему тоже не верим.',
      'NEXT_PUBLIC_ вшивают при сборке: поменяли на готовом сайте, соберите заново.',
      'Данные в файле JSON годятся для учёбы. В настоящем проекте берут базу, например через Prisma.',
    ],
  };
})();
