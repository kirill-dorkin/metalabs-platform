/* React #16. Мутации и инвалидация кэша
   Переделан 27.11 по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0.
   23.12 доработан для новичков (Кирилл: «чтобы темы понятно разбирались даже для новичка»): пять тем вместо трёх
   (useMutation, invalidateQueries, setQueryData, связанные ключи, оптимистичное удаление), у каждой вопрос до и действие
   после; «без кода» продолжает картину React #15 (меню на кухне и фото меню в телефоне). Свой вид «мутация и кэш» стоит
   дополнительным слайдом после темы 5. Задания практики прежние.
   01.01.2027 проект урока «Гостевая книга» вместо набора кода, домашнее по ступени 4 (docs/PRACTICE.md). */
(() => {
  const CODE = 'const add = useMutation({\n  mutationFn: addItem,\n  onSuccess: () =>\n    queryClient.invalidateQueries({ queryKey: ["items"] }),\n});\nconst remove = useMutation({\n  mutationFn: deleteItem,\n  onMutate: async (id: number) => {\n    await queryClient.cancelQueries({ queryKey: ["items"] });\n    const prev = queryClient.getQueryData<Item[]>(["items"]);\n    queryClient.setQueryData<Item[]>(["items"], (old) =>\n      old?.filter((i) => i.id !== id));\n    return { prev };\n  },\n  onError: (_error, _id, context) =>\n    queryClient.setQueryData(["items"], context?.prev),\n  onSettled: () =>\n    queryClient.invalidateQueries({ queryKey: ["items"] }),\n});';
  // ev: [дорожка, текст]: comp — интерфейс, store — кэш, net — сервер
  const M = [
    { line: [1, 2], ev: [['comp', 'add.mutate("Сыр") · isPending']], cache: ['Хлеб', 'Молоко'], fresh: 'fresh', ui: ['Хлеб', 'Молоко'], busy: true,
      say: 'Клик «Добавить» вызвал `add.mutate("Сыр")`: mutationFn отправляет товар на сервер. Пока ответа нет, `isPending` равно true, кнопка выключена.', term: 'mutation — изменение на сервере' },
    { line: [2], ev: [['comp', 'add.mutate("Сыр")'], ['net', 'POST /items · 200']], cache: ['Хлеб', 'Молоко'], fresh: 'fresh', ui: ['Хлеб', 'Молоко'], busy: true,
      say: 'Сервер сохранил «Сыр». Кэш об этом не знает: на странице всё ещё два товара.', term: 'POST — запрос «добавить»' },
    { line: [3, 4], ev: [['net', 'POST /items · 200'], ['store', 'invalidateQueries(…) → устарело']], cache: ['Хлеб', 'Молоко'], fresh: 'stale', ui: ['Хлеб', 'Молоко'],
      say: 'Сработал onSuccess: `invalidateQueries` пометил список устаревшим. Список сейчас на экране, поэтому React Query сразу загружает его заново.', term: 'invalidate — пометить устаревшим' },
    { line: [4], ev: [['store', 'invalidateQueries(…)'], ['net', 'GET /items · 200'], ['comp', 'список обновился']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'],
      say: 'Пришёл свежий список, страница обновилась. На экране то, что лежит на сервере. Цена этого: один лишний GET.', term: 'refetch — повторная загрузка' },
    { line: [8, 9, 10, 11, 12, 13], ev: [['comp', 'remove.mutate(2)'], ['store', 'снимок prev · убрали Молоко из кэша']], cache: ['Хлеб', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Сыр'], ghost: 'Молоко',
      say: 'Удаление оптимистично: onMutate сохранил снимок списка и убрал «Молоко» из кэша сразу, до ответа сервера.', term: 'optimistic update — показать сразу' },
    { line: [15, 16], ev: [['store', 'убрали Молоко'], ['net', 'DELETE /items/2 · ошибка'], ['store', 'onError → вернули снимок']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'], back: 'Молоко',
      say: 'Сервер отказал. onError кладёт снимок обратно, и «Молоко» вернулось. Рядом показывают текст ошибки.', term: 'rollback — откат' },
    { line: [17, 18], ev: [['store', 'onSettled → invalidate'], ['net', 'GET /items · 200']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'],
      say: 'onSettled срабатывает и после успеха, и после ошибки: список ещё раз загружается с сервера. Кэш совпадает с базой.', term: 'onSettled — запрос завершился' },
  ];
  const LANE = { comp: 'интерфейс', store: 'кэш', net: 'сервер' };

  window.LESSON = {
    track: 'react', n: 16, title: 'Мутации и инвалидация кэша', standard: 2,
    methods: ['useMutation', 'useQuery', 'useQueryClient', 'useIsMutating', 'invalidateQueries', 'setQueryData', 'getQueryData', 'cancelQueries', 'mutate'],
    materials: {
      joint: { title: 'Практика: список покупок с сервером', files: ['src/App.tsx', 'src/server.ts', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: заметки с сервером', files: ['src/App.tsx', 'src/server.ts', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: добавление и удаление', files: ['src/App.tsx', 'src/server.ts', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Добавление и удаление»

Админка магазина на TanStack Query: товары и статистика лежат на сервере, вы их меняете. Новый товар, скидка, удаление сразу по клику и возврат строки, если сервер отказал. В конце удалённый по ошибке товар можно вернуть одной кнопкой.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, код пишите там же, под строкой «ВАШ КОД». Шаги говорят, какой нужен результат, а чем его получить, решаете вы. Функции сервера готовы в src/server.ts, этот файл не меняем.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов):
• шаги 1 и 2: список товаров и статистика, два запроса;
• шаг 3: форма, новый товар виден в списке и в статистике;
• шаг 4: текст ошибки сервера, кнопка ждёт ответа;
• шаг 5: скидка 10%, новая цена берётся из ответа сервера;
• шаги 6 и 7: товар исчезает сразу, а при отказе сервера возвращается;
• шаг 8: видно, какая строка сейчас сохраняется;
• шаг 9: кнопка «Вернуть» для удалённого товара.
Бонус по желанию: значок «сохраняем».

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Отправить изменение на сервер через useMutation', 'mutation', '`mutationFn` отправляет данные, `mutate()` запускает по клику'],
        ['Обновить список после изменения на сервере', 'invalidate', '`invalidateQueries` помечает ключ устаревшим, список грузится заново'],
        ['Положить ответ сервера в кэш без нового запроса', 'setdata', '`setQueryData` кладёт ответ сервера в кэш, лишний GET не нужен'],
        ['Найти все запросы, которые задело изменение', 'keys', 'Обновляют ключи всех экранов с этими данными, ключ это префикс'],
        ['Удалить строку до ответа сервера с откатом при ошибке', 'optimistic', '`onMutate` делает снимок и меняет кэш, `onError` возвращает снимок'],
      ],
    },
    end: {
      next: 'React #17: командный хакатон, старт проекта команды.',
    },

    // «Без кода» (шаблон движка scene): продолжает картину React #15. Цену меняют на кухне (сервер), а фото меню в телефоне
    // (кэш) остаётся старым, пока его не обновят. Мутация так же: изменение уходит на сервер, копию в кэше обновляют потом
    scene: { main: { steps: [
      { art: 'form', label: 'Бланк на кухню', title: 'НОВАЯ ЦЕНА', rows: [['Блюдо', 'Латте'], ['Цена', '300']], edit: 2,
        say: 'Администратор кафе меняет цену: пишет на бланке «латте 300» и отдаёт бланк на кухню.' },
      { art: 'board', label: 'Кухня записала', screen: true, title: 'КУХНЯ', rows: [['Латте', '300'], ['Раф', '300']],
        say: 'Кухня записала новую цену в своё меню. Как и в прошлом уроке, настоящие цены знает только кухня.' },
      { art: 'phone', label: 'Фото устарело', title: 'ФОТО МЕНЮ', rows: [['Латте', '250'], ['Раф', '300']], bad: 1,
        say: 'А у гостя в телефоне утреннее фото меню: латте за 250. Фото само не узнает, что цена поменялась.' },
      { art: 'editor', label: 'В React Query', ok: true, lines: ['price.mutate(300);', '// сервер: 300, кэш: 250', 'invalidateQueries({', '  queryKey: ["menu"] });'], bad: [3, 0, 17], tip: 'загрузить заново',
        say: 'В коде так же: mutate отправляет изменение на сервер, а invalidateQueries отмечает копию в кэше старой, и её загружают заново.' },
    ], sum: 'Изменение отправляют на сервер, а копию в кэше потом обновляют.', term: 'mutation — изменение данных на сервере' } },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос; код карточки не длиннее 4 строк
      mutation: {
        prompt: 'что получится?', cols: 2, file: 'AddItem.tsx',
        items: [
          ['const add = useMutation({\n  mutationFn: addItem,   // POST /items\n});\n// компонент появился на экране', '0', 'number', 'Сколько запросов ушло на сервер?', '`useMutation` только описывает изменение. useQuery из React #15 грузит сам, а мутация ждёт вызова `add.mutate(…)`.'],
          ['const click = () => add.mutate("Сыр");\n<button onClick={click}>Добавить</button>\n// нажали кнопку два раза подряд', '2', 'number', 'Сколько раз сервер получит «Сыр»?', 'Каждый вызов `mutate` это новый запрос. Поэтому, пока ответа нет, кнопку выключают: `disabled={add.isPending}`.'],
        ],
      },
      setdata: {
        prompt: 'что получится?', cols: 1, file: 'Items.tsx',
        items: [
          ['useMutation({\n  mutationFn: toggleItem,   // PATCH, в ответе товар целиком\n  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),\n});', '2: PATCH и GET', 'string', 'Сколько запросов уйдёт после клика «✓»?', 'PATCH меняет товар, потом invalidate загружает весь список ещё раз. Хотя обновлённый товар уже пришёл в ответе на PATCH.'],
          ['const list = [{ id: 1, bought: false }, { id: 2, bought: false }];\nconst updated = { id: 1, bought: true };\nlist.map((i) => (i.id === updated.id ? updated : i));', 'id 1 куплен, id 2 как был', 'object', 'Что вернёт map?', '`map` даёт новый массив, где заменён только товар с тем же id. Так обновляют список в кэше без запроса.'],
        ],
      },
      optimistic: {
        prompt: 'что получится?', cols: 2, file: 'Items.tsx',
        items: [
          ['// удаление, в onSuccess invalidate\n// сервер отвечает 2 секунды\nremove.mutate(2);', '2 с + GET', 'string', 'Когда исчезнет строка?', 'invalidate ждёт ответа сервера, потом ещё GET. Две секунды строка стоит на месте, и человек жмёт «✕» второй раз.'],
          ['// строку убирают из кэша сразу,\n// а сервер ответил ошибкой\nremove.mutate(2);', 'строки нет', 'string', 'Что на экране?', 'Экран показывает неправду: товар на сервере остался. Поэтому до изменения сохраняют снимок списка, а при ошибке возвращают его.'],
        ],
      },
    },

    views: {
      // Мутация: интерфейс → сервер → кэш
      mutation(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, M.length - 1)), t = M[i];
        const ev = t.ev.map(([lane, text], k) => '<div class="th-ev ' + lane + (k === t.ev.length - 1 ? ' last' : '') + '"><span>' + LANE[lane] + '</span><code>' + h.esc(text) + '</code></div>').join('');
        const ui = t.ui.map((x) => '<li class="' + (x === t.back ? 'back' : '') + '">' + h.esc(x) + '</li>').join('') + (t.ghost ? '<li class="ghost">' + h.esc(t.ghost) + '</li>' : '');
        return '<div class="pair th-pair"><div class="pane left"><div class="pane-heading"><span>App.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + M.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, M.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="th-log"><span class="caps">что произошло</span>' + ev + '</div>'
          + '<div class="th-grid"><div class="th-state"><span class="caps">кэш ["items"]</span><div><em>данные</em><code>' + t.cache.length + ' шт.</code></div><div><em>состояние</em><code class="' + (t.fresh === 'stale' ? 'loading' : 'ok') + '">' + (t.fresh === 'stale' ? 'устарело' : 'актуально') + '</code></div><div><em>мутация</em><code>' + (t.busy ? 'isPending' : '—') + '</code></div></div>'
          + '<div class="th-ui mu-ui"><span class="caps">страница</span><ul>' + ui + '</ul><button class="' + (t.busy ? 'off' : '') + '">Добавить</button></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: как менять данные на сервере. Отправляем изменение через useMutation, обновляем после него кэш и не показываем на экране устаревшие данные.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. В React #15 данные только читали с сервера. Сегодня их меняем, и кэш должен об этом узнать.' },
      { self: 'Разминка по уроку React #15: пока данные свежие (staleTime не прошёл), React Query берёт их из кэша без запроса. Даже если на сервере уже что-то поменялось.\n\nСегодня научим кэш узнавать об изменениях.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>кэш</em>', lead: 'Урок React #15: свежие данные.', minutes: 2,
        code: 'useQuery({ queryKey: ["items"], queryFn: getItems,\n  staleTime: 60_000 });   // минуту свежие\n\n// на сервер добавили товар (POST),\n// через 10 секунд вернулись к списку',
        question: 'Что покажет список?', choices: ['Новый товар', 'Старый список из кэша', 'Ошибку', 'Пустой список'], correct: 1,
        explain: 'Минута не прошла, данные свежие, и запроса нет. Кэш не знает, что на сервере добавили товар.', notes: 'Голосование. Это проблема всего урока: держите её на виду.' },
      { self: 'Разминка по уроку React #6: форму отправляют через onSubmit, первой строкой preventDefault, иначе браузер перезагрузит страницу.\n\nСегодня такая форма будет отправлять данные на сервер.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>отправку формы</em>', lead: 'Урок React #6: onSubmit.', minutes: 2,
        code: 'function submit(e: React.FormEvent) {\n  ___;\n  // здесь отправим title на сервер\n}', question: 'Что первой строкой?',
        choices: ['e.preventDefault()', 'setTitle("")', 'return', 'e.stopPropagation()'], correct: 0,
        explain: 'Без preventDefault браузер перезагрузит страницу: запрос оборвётся, а набранный текст пропадёт.', notes: 'Голосование.' },
      { self: 'В React #15 кэш сравнили с фото меню в телефоне: смотреть быстро, но настоящие цены знает кухня.\n\nСегодня цену меняют. Изменение уходит на кухню (сервер), а фото (кэш) само об этом не узнает: его нужно обновить.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Мутация: <em>изменить и обновить кэш</em>',
        lead: 'Цену поменяли на кухне, а фото меню старое.', minutes: 2,
        notes: 'Без кода. Начните с вопроса: «кухня подняла цену латте. Что видно на фото меню, которое гость снял утром?» Старая цена. Потом шаги. Главное: изменение идёт на сервер, а копию в кэше обновляют отдельно.' },

      // ── Тема 1. useMutation
      { self: 'Это новая запись, её ещё не объясняли. Подумайте, что получится, и только потом откройте карточку: под ответом будет объяснение.', type: 'guess', demo: 'mutation',
        tag: 'как думаете', section: 'Мутация', title: 'Когда уйдёт <em>запрос</em>?', lead: 'useMutation: хук, который отправляет изменение.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии до открытия. Первая карточка: многие ждут 1, как у useQuery. Вторая: подведите к выводу «кнопку надо выключать».' },
      { self: 'В React #15 useQuery загружал данные сам, как только компонент появился на экране. Изменение так запускать нельзя: товар добавлялся бы при каждом показе.\n\nПоэтому useMutation только описывает изменение. mutationFn это функция, которая отправляет данные на сервер, здесь addItem: она шлёт POST /items. Запускает отправку mutate, его вызывают в обработчике: отправка формы, клик.\n\nСтатусы похожи на useQuery: isPending, пока ждём ответа (кнопку выключаем, чтобы не отправить товар дважды), isError и error, если сервер отказал.',
        id: 'mutation', focus: [[1, 3], [5, 8], [12, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Мутация', title: 'useMutation: <em>отправить изменение</em>',
        lead: 'Запуск по клику.', minutes: 3, file: 'AddItem.tsx',
        code: 'const add = useMutation({\n  mutationFn: addItem,   // (title) => POST /items\n});\n\nfunction submit(e: React.FormEvent) {\n  e.preventDefault();\n  add.mutate(title);     // запуск: отправить title\n}\n\n<form onSubmit={submit}>\n  <input value={title} onChange={(e) => setTitle(e.target.value)} />\n  <button disabled={add.isPending}>Добавить</button>\n  {add.isError && <p className="error">{add.error.message}</p>}\n</form>',
        items: [['mutationFn', 'Шлёт данные на сервер, сама не запускается.', 'mutation — изменение данных'], ['mutate', 'Запуск в обработчике: клик, форма.', 'trigger — запуск'], ['Статусы', 'isPending: ждём ответа. isError: сервер отказал.', 'mutation state — статус']],
        notes: 'Положите рядом useQuery из React #15: там ключ и queryFn, здесь только mutationFn, ключа нет. Спросите: «почему мутация не запускается сама?» Иначе товар добавлялся бы при каждом показе. Текст ошибки (add.error.message) присылает сервер: в практике это «Пустое название».' },
      { self: 'Попробуйте сами: форма добавляет заметку на сервер. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Мутация', title: 'Добавьте <em>заметку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// addNote(text) отправляет заметку на сервер\n// запуск по кнопке «Добавить»\n// пока ждём ответа, кнопка выключена\n// сервер отказал: показать текст ошибки']],
        file: 'Notes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const add = useMutation({ mutationFn: ___ });\n\n<button disabled={add.___}\n  onClick={() => add.___(text)}>\n  Добавить\n</button>\n{add.___ && <p>{add.error.message}</p>}',
        answer: 'const add = useMutation({ mutationFn: addNote });\n\n<button disabled={add.isPending}\n  onClick={() => add.mutate(text)}>\n  Добавить\n</button>\n{add.isError && <p>{add.error.message}</p>}',
        lines: [['mutationFn: addNote', 'функция, которая отправляет заметку.'], ['add.isPending', 'ответа ещё нет: кнопка выключена.'], ['add.mutate(text)', 'запуск по клику.'], ['add.isError', 'сервер отказал: показываем его текст.']],
        notes: 'Ответы вслух по одному. Доп. вопрос: «список заметок после добавления обновится сам?» Нет, об этом следующая тема.' },

      // ── Тема 2. invalidateQueries
      { self: 'Подумайте до объяснения: товар добавили через useMutation, сервер ответил «готово», а список на экране старый. Как заставить его обновиться?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Перезапрос', title: 'Как <em>обновить список</em>?', lead: 'Сервер сохранил товар, список старый.', minutes: 1,
        question: 'Что сделать после успешного добавления?', choices: ['Сказать кэшу, что список устарел', 'Перезагрузить страницу (F5)', 'Вызвать useQuery ещё раз в обработчике', 'Скопировать список в useState'],
        correct: 0, explain: 'Для кэша данные ещё свежие: он не знает, что сервер изменился. Ему говорят «список устарел», и React Query сам загружает его заново.',
        notes: 'Голосование до объяснения. F5 работает, но сбрасывает всю страницу и поля формы. useQuery в обработчике вызвать нельзя: хуки вызывают только в теле компонента (правила хуков, React #3).' },
      { self: 'useQueryClient даёт тот же кэш, который в React #15 создали в main.tsx. Через него с кэшем и разговаривают.\n\nonSuccess в useMutation срабатывает, когда сервер ответил без ошибки. В нём вызывают invalidateQueries с ключом списка: данные помечаются устаревшими. Список сейчас на экране, поэтому React Query сразу загружает его заново.\n\nУ mutate есть свой onSuccess: он срабатывает только для этого вызова. В нём очищают поле формы. Если сервер откажет, текст в поле останется, и набирать его заново не придётся.',
        id: 'invalidate', focus: [[1, 1], [3, 8], [10, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Перезапрос', title: 'invalidateQueries: <em>обновить список</em>',
        lead: 'Список загрузится заново.', minutes: 3, file: 'Items.tsx',
        code: 'const queryClient = useQueryClient();   // кэш из main.tsx\n\nconst add = useMutation({\n  mutationFn: addItem,\n  onSuccess: () => {                    // сервер ответил без ошибки\n    queryClient.invalidateQueries({ queryKey: ["items"] });\n  },\n});\n\n// в submit: колбэк только этого вызова\nadd.mutate(title, {\n  onSuccess: () => setTitle(""),       // очистить поле\n});',
        items: [['useQueryClient', 'Тот же кэш, что в main.tsx.', 'QueryClient — хранилище кэша'], ['invalidateQueries', 'Помечает ключ устаревшим: список загрузится заново.', 'invalidate — пометить устаревшим'], ['onSuccess в mutate', 'Только этот вызов: очистить поле.', 'callback — функция «потом»']],
        notes: 'Вернитесь к разминке 1: вот ответ на неё. Ключ тот же, что в useQuery списка: ["items"]. Спросите: «почему поле не очищаем сразу после mutate?» Сервер может отказать, и текст пропадёт.' },
      { self: 'Попробуйте сами: после добавления заметки список должен обновиться, а поле очиститься.', type: 'try', tag: 'пропуски', section: 'Перезапрос', title: 'Обновите <em>заметки</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// заметки загружает useQuery с ключом ["notes"]\n// после добавления список загрузить заново\n// поле text очистить только после успеха']],
        file: 'Notes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const add = useMutation({\n  mutationFn: addNote,\n  ___: () =>\n    queryClient.___({ queryKey: ___ }),\n});\n\nadd.mutate(text, { onSuccess: () => ___ });',
        answer: 'const add = useMutation({\n  mutationFn: addNote,\n  onSuccess: () =>\n    queryClient.invalidateQueries({ queryKey: ["notes"] }),\n});\n\nadd.mutate(text, { onSuccess: () => setText("") });',
        lines: [['onSuccess', 'сработает, когда сервер ответил без ошибки.'], ['invalidateQueries', 'помечает ["notes"] устаревшим: список загрузится заново.'], ['setText("")', 'очищает поле только после успеха.']],
        notes: 'Частая ошибка: ключ "notes" строкой без скобок. Ключ всегда массив, как в useQuery.' },

      // ── Тема 3. setQueryData
      { self: 'Подумайте, что получится, и только потом откройте карточку. Вторая карточка про map из уроков по массивам: он понадобится в теме.', type: 'guess', demo: 'setdata',
        tag: 'как думаете', section: 'Ответ в кэш', title: 'Нужен ли <em>второй запрос</em>?', lead: 'Сервер в ответе прислал товар целиком.', minutes: 2,
        notes: 'Первая карточка: invalidate работает, но GET лишний, товар уже пришёл. Вторая: вспоминаем map и замену одного элемента, как в React #3.' },
      { self: 'invalidate работает всегда, но после каждого изменения делает лишний GET. Часто сервер сам присылает изменённый объект: toggleItem вернул товар с bought: true.\n\nonSuccess получает этот ответ первым параметром. setQueryData кладёт данные в кэш по ключу, и экран обновляется без запроса.\n\nВторым значением передают функцию: она получает старый список и возвращает новый, как setCount((prev) => …) в React #3. old может быть undefined, если список ещё не загружали, поэтому old?.map.',
        id: 'setdata', focus: [[1, 3], [4, 4], [5, 6]], type: 'theory', tag: 'тема 3 из 5', section: 'Ответ в кэш', title: 'setQueryData: <em>ответ в кэш</em>',
        lead: 'Без лишнего GET.', minutes: 3, file: 'Items.tsx',
        code: 'const toggle = useMutation({\n  mutationFn: toggleItem,        // PATCH /items/1\n  onSuccess: (updated) => {      // ответ: товар целиком\n    queryClient.setQueryData<Item[]>(["items"], (old) =>\n      old?.map((i) => (i.id === updated.id ? updated : i)),\n    );\n  },\n});\n\n<button onClick={() => toggle.mutate(item.id)}>✓</button>',
        items: [['Ответ', 'onSuccess получает то, что вернула mutationFn.', 'response — ответ сервера'], ['setQueryData', 'Пишет данные в кэш по ключу.', 'direct update — запись'], ['(old) => …', 'Старый список на входе, новый на выходе.', 'updater — обновление']],
        notes: 'Когда что выбирать: сервер вернул объект целиком, setQueryData. Сервер не вернул ничего полезного или изменение задело многое, invalidate. Не уверены: invalidate.' },
      { self: 'Попробуйте сами: сервер переименовал заметку и вернул её с новым текстом. Положите ответ в кэш без нового запроса.', type: 'try', tag: 'пропуски', section: 'Ответ в кэш', title: 'Переименуйте <em>заметку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// updateNote({ id, text }) вернёт заметку с новым текстом\n// положить её в кэш ["notes"] вместо старой\n// без GET']],
        file: 'Notes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const rename = useMutation({\n  mutationFn: updateNote,\n  ___: (note) =>\n    queryClient.___<Note[]>(["notes"], (old) =>\n      old?.map((n) => (n.id === note.id ? ___ : n))),\n});',
        answer: 'const rename = useMutation({\n  mutationFn: updateNote,\n  onSuccess: (note) =>\n    queryClient.setQueryData<Note[]>(["notes"], (old) =>\n      old?.map((n) => (n.id === note.id ? note : n))),\n});',
        lines: [['onSuccess: (note)', 'note это ответ сервера: заметка с новым текстом.'], ['setQueryData', 'кладёт новый список в кэш без GET.'], ['? note : n', 'заменяет только заметку с тем же id.']],
        notes: 'Спросите: «сколько запросов теперь уйдёт?» Один, PATCH. Частая ошибка: вернуть из функции только note, и список превратится в одну заметку.' },

      // ── Тема 4. Связанные ключи
      { self: 'Подумайте до объяснения: новый товар появился в списке, а в статистике «Всего товаров» осталось старое число. Почему?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Ключи', title: 'Статистика <em>отстала</em>', lead: 'Список новый, число старое.', minutes: 2,
        code: 'onSuccess: () => {\n  queryClient.invalidateQueries({ queryKey: ["products"] });\n}', question: 'Почему статистика старая?',
        choices: ['Обновили только ["products"], а ["stats"] нет', 'Сервер ответил ошибкой', 'Слишком маленький staleTime', 'Нужен retry'], correct: 0,
        explain: 'Изменение видно на двух экранах, а устаревшим пометили только один ключ. Обновлять нужно все запросы, которые изменение задело.',
        notes: 'Голосование до объяснения. Такая страница будет в домашнем задании: список товаров и статистика.' },
      { self: 'После изменения задайте вопрос: на каких экранах оно видно? Новый товар меняет список и статистику, значит, устаревшими помечают оба ключа.\n\nКлюч сравнивается по началу: ["products"] пометит и ["products", "audio"], и ["products", 5]. Одним вызовом обновляются все варианты списка.\n\nЕщё для бонуса в домашнем задании: useIsMutating() возвращает, сколько изменений идёт сейчас. По нему рисуют общий значок «сохраняем…».',
        id: 'keys', focus: [[1, 3], [7, 10], [13, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Ключи', title: 'Связанные запросы: <em>все ключи</em>',
        lead: 'Всё, что покажет изменение.', minutes: 3, file: 'Products.tsx',
        code: '// на странице два запроса: список и статистика\nuseQuery({ queryKey: ["products"], queryFn: getProducts });\nuseQuery({ queryKey: ["stats"], queryFn: getStats });\n\nconst create = useMutation({\n  mutationFn: createProduct,\n  onSuccess: () => {          // новый товар меняет оба\n    queryClient.invalidateQueries({ queryKey: ["products"] });\n    queryClient.invalidateQueries({ queryKey: ["stats"] });\n  },\n});\n\n// ключ сравнивается по началу, устареют и\n// ["products", "audio"], ["products", 5]',
        items: [['Два ключа', 'Список и статистика.', 'related queries — связанные'], ['Оба устарели', 'Новый товар меняет оба.', 'invalidate — пометить устаревшим'], ['Префикс', 'Ключ сравнивается по началу.', 'prefix — начало ключа']],
        notes: 'Спросите: «а профиль пользователя после нового товара обновлять?» Нет, он не зависит от товаров. Лишнее не трогаем: каждый ключ это запрос на сервер. В React #17 ключи соберут в одном объекте (habitKeys).' },
      { self: 'Проверьте себя: вызвали invalidateQueries с ключом ["products"]. Какие запросы устареют?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Ключи', title: 'Ключ <em>как префикс</em>', lead: 'invalidateQueries({ queryKey: ["products"] }).', minutes: 2, question: 'Какие запросы устареют?',
        choices: ['Все, чей ключ начинается с "products"', 'Только ["products"]', 'Все запросы приложения', 'Никакие'], correct: 0,
        explain: 'Ключ сравнивается по началу: ["products", "audio"] и ["products", 5] тоже устареют. ["stats"] не начинается с "products", его не тронут.', notes: 'Голосование.' },

      // ── Тема 5. Оптимистичное удаление
      { self: 'Подумайте, что получится, и только потом откройте карточку.', type: 'guess', demo: 'optimistic',
        tag: 'как думаете', section: 'Оптимистично', title: 'Строка исчезнет <em>сразу</em>?', lead: 'Сервер отвечает медленно, а иногда отказывает.', minutes: 2,
        notes: 'Первая карточка: жить с задержкой неприятно, лайки и галочки так не делают. Вторая: показать сразу можно, но тогда нужен план на случай отказа.' },
      { self: 'Оптимистично значит «сразу считаем, что сервер согласится». Строка исчезает по клику, до ответа.\n\nonMutate срабатывает до запроса. cancelQueries отменяет загрузку списка, которая уже в пути: иначе её старый ответ вернёт строку. getQueryData достаёт текущий список: это снимок. setQueryData убирает строку. return { prev } передаёт снимок дальше.\n\nonError получает снимок третьим параметром (context) и кладёт его обратно: строка вернулась. Подчёркивание в _error и _id значит «параметр не нужен», но его место занято.\n\nonSettled срабатывает в конце в любом случае и сверяет список с сервером.',
        id: 'optimistic', focus: [[3, 4], [5, 9], [10, 11], [12, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Оптимистично', title: 'Оптимистично: <em>сразу и с откатом</em>',
        lead: 'Строка исчезает сразу.', minutes: 3, file: 'Items.tsx',
        code: 'const remove = useMutation({\n  mutationFn: deleteItem,\n  onMutate: async (id: number) => {      // до запроса\n    await queryClient.cancelQueries({ queryKey: ["items"] });\n    const prev = queryClient.getQueryData<Item[]>(["items"]);\n    queryClient.setQueryData<Item[]>(["items"], (old) =>\n      old?.filter((i) => i.id !== id));    // убрали сразу\n    return { prev };                       // снимок для отката\n  },\n  onError: (_error, _id, context) =>      // сервер отказал\n    queryClient.setQueryData(["items"], context?.prev),\n  onSettled: () =>                        // после успеха и ошибки\n    queryClient.invalidateQueries({ queryKey: ["items"] }),\n});',
        items: [['onMutate', 'До запроса: остановить загрузку.', 'optimistic update — показать сразу'], ['Снимок', 'Сохранить список, убрать строку.', 'snapshot — снимок'], ['onError', 'Отказ: вернуть снимок.', 'rollback — откат'], ['onSettled', 'В конце: загрузить заново.', 'settled — завершилась']],
        notes: 'Четыре части по пробелу: onMutate и cancelQueries, снимок и удаление строки, onError, onSettled. На каждой спрашивайте: «что сейчас в кэше?» Где так делают: лайки, галочки «куплено», удаление из списка. Где не делают: оплата, заказ, всё, где ошибка дорого стоит.' },
      { self: 'Попробуйте сами: удаление заметки сразу, с откатом при ошибке.', type: 'try', tag: 'пропуски', section: 'Оптимистично', title: 'Откат <em>заметки</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// заметка исчезает по клику, до ответа сервера\n// перед этим сохранить снимок списка\n// сервер отказал: вернуть снимок']],
        file: 'Notes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'onMutate: async (id: number) => {\n  await queryClient.cancelQueries({ queryKey: ["notes"] });\n  const prev = queryClient.___<Note[]>(["notes"]);\n  queryClient.setQueryData<Note[]>(["notes"], (old) =>\n    old?.filter((n) => n.id !== id));\n  return { ___ };\n},\nonError: (_error, _id, context) =>\n  queryClient.setQueryData(["notes"], context?.___),',
        answer: 'onMutate: async (id: number) => {\n  await queryClient.cancelQueries({ queryKey: ["notes"] });\n  const prev = queryClient.getQueryData<Note[]>(["notes"]);\n  queryClient.setQueryData<Note[]>(["notes"], (old) =>\n    old?.filter((n) => n.id !== id));\n  return { prev };\n},\nonError: (_error, _id, context) =>\n  queryClient.setQueryData(["notes"], context?.prev),',
        lines: [['getQueryData', 'достаёт текущий список: это снимок.'], ['return { prev }', 'передаёт снимок в onError.'], ['context?.prev', 'кладёт снимок обратно: заметка вернулась.']],
        notes: 'Спросите: «что будет, если забыть return { prev }?» context будет пустым, и откатить нечем.' },
      { optional: true, self: 'Пройдите по шагам: интерфейс, кэш и сервер во время мутации. Сначала добавление с invalidate, потом удаление с откатом.', type: 'mutation', tag: 'по шагам', section: 'Оптимистично', title: 'Мутация и <em>кэш</em> по шагам',
        lead: 'Нажимайте «Следующий шаг»: интерфейс, кэш и сервер.', minutes: 3, steps: M.length,
        notes: 'Повторение двух тем на одном коде: invalidate (шаги 1–4) и оптимистичное удаление с откатом (шаги 5–7). Перед каждым шагом спрашивайте: «что сейчас в кэше?»' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Что сломалось после изменения.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какие ключи устарели после изменения?» Если есть время, откройте консоль и покажите, какие GET ушли после изменения: это и есть устаревшие ключи.' },
      { type: 'type', project: 'Гостевая книга', tag: 'проект урока', section: 'Практика', title: 'Гостевая книга <em>лагеря</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 17, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он готовит мутацию. На красном пульте видно, сколько записей на сервере, сколько в книге и какие запросы ушли. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Главное место после шага 2: на сервере 4 записи, в книге 3. Спросите «почему?» до того, как начнут шаг 3. Кто закончил, пусть сравнит журнал пульта: после новой записи ушли два GET, после сердечка ни одного.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список покупок</em>',
        lead: 'Добавить, ошибка, отметить через setQueryData, удалить оптимистично.', minutes: 23, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Дальше командный хакатон.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: заметки. Добавить, показать ошибку сервера, закрепить, переименовать и удалить.\n\nПосле каждого шага смотрите в консоли, какие запросы ушли на сервер. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>заметки</em>',
        lead: 'Добавить, ошибка сервера, закрепить, переименовать, удалить.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Добавили, а не видно', problem: 'Добавили товар, сервер его сохранил, а список на странице старый.', ask: 'Что нужно сообщить кэшу?', bad: 'useMutation({ mutationFn: addItem });\n// сервер сохранил, список старый', good: 'useMutation({\n  mutationFn: addItem,\n  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),\n});', why: 'Кэш не знает об изменениях на сервере. После успеха пометьте список устаревшим.' },
      { title: 'Счётчик не обновился', problem: 'Список обновился, а счётчик в статистике старый.', ask: 'Какие ещё запросы показывают эти данные?', bad: 'onSuccess: () =>\n  queryClient.invalidateQueries({ queryKey: ["products"] })\n// а ["stats"] старый', good: 'onSuccess: () => {\n  queryClient.invalidateQueries({ queryKey: ["products"] });\n  queryClient.invalidateQueries({ queryKey: ["stats"] });\n}', why: 'Помечайте устаревшими все запросы, которые показывают изменённые данные.' },
      { title: 'Нечем откатить', problem: 'Удаление не прошло, а строку нечем вернуть на место.', ask: 'Что сохранить до оптимистичного изменения?', bad: 'onMutate: (id) => {\n  queryClient.setQueryData(["items"], …);\n}', good: 'onMutate: async (id) => {\n  await queryClient.cancelQueries({ queryKey: ["items"] });\n  const prev = queryClient.getQueryData(["items"]);\n  …\n  return { prev };\n}', why: 'Без снимка onError не вернёт строку на место.' },
      { title: 'Старый ответ перетёр', problem: 'Оптимистично удалили строку, а через секунду она вернулась.', ask: 'Какой запрос перетёр изменение?', bad: 'onMutate: (id) => {\n  // без cancelQueries\n  queryClient.setQueryData(…);\n}', good: 'await queryClient.cancelQueries({ queryKey: ["items"] });', why: 'Загрузка списка, которая уже шла, вернулась позже и записала в кэш старый список со строкой.' },
      { title: 'Мутация в теле компонента', problem: 'Открыли список, и запросы на добавление пошли без конца.', ask: 'Где вызывается mutate?', bad: 'function List() {\n  add.mutate("Сыр");\n  …\n}', good: '<button onClick={() => add.mutate("Сыр")}>', why: 'mutate вызывают только по событию. В теле компонента он срабатывает при каждой отрисовке.' },
      { title: 'Форма не очищается', problem: 'Сервер не принял товар, а поле уже очистилось, и текст потерян.', ask: 'Когда очищать форму?', bad: 'add.mutate(title);\nsetTitle("");   // очистили даже при ошибке', good: 'add.mutate(title, {\n  onSuccess: () => setTitle(""),\n});', why: 'Очищайте поле, только когда сервер принял данные. Иначе текст пропадёт.' },
    ],

    practice: {
      joint: {
        title: 'Список покупок с сервером', files: 'src/App.tsx',
        tasks: [
          ['Список', 'useQuery', 'повтор'],
          ['Добавить', 'useMutation', 'НОВОЕ'],
          ['Сохраняем', 'isPending', 'кнопка'],
          ['Ошибка', 'isError', 'сервер'],
          ['Отметить', 'setQueryData', 'НОВОЕ'],
          ['Удалить', 'оптимистично', 'НОВОЕ'],
          ['Очистить', 'mutate(…, { onSuccess })', 'форма'],
          ['F5', 'данные на сервере', 'проверка'],
        ],
      },
      solo: {
        title: 'Заметки с сервером', files: 'src/App.tsx',
        tasks: [
          ['Список', 'useQuery', 'GET'],
          ['Добавить', 'invalidate', 'POST'],
          ['Ошибка', 'isError', 'сервер'],
          ['Закрепить', 'оптимистично', 'PATCH'],
          ['Переименовать', 'setQueryData', 'ответ'],
          ['Удалить', 'invalidate', 'DELETE'],
          ['Какая строка', 'variables', 'saving'],
          ['Счётчик', 'select', 'общий кэш'],
        ],
      },
    },

    glossary: [
      ['Мутация', 'mutation', '«мутейшн»', 'useMutation'],
      ['Запустить', 'mutate', '«мьютейт»', 'add.mutate(x)'],
      ['Функция мутации', 'mutationFn', '«мутейшн фн»', 'addItem'],
      ['Инвалидация', 'invalidation', '«инвалидейт»', 'invalidateQueries'],
      ['Записать в кэш', 'setQueryData', '«сет квери дата»', 'ответ → кэш'],
      ['Прочитать кэш', 'getQueryData', '«гет квери дата»', 'снимок'],
      ['Отменить запросы', 'cancelQueries', '«кэнсел»', 'перед оптимистичным'],
      ['Оптимистичное обновление', 'optimistic update', '«оптимистик»', 'onMutate'],
      ['Откат', 'rollback', '«ролбэк»', 'onError → prev'],
      ['Снимок', 'snapshot', '«снапшот»', 'return { prev }'],
      ['Завершение', 'onSettled', '«он сетлд»', 'успех или ошибка'],
      ['Что передали в mutate', 'variables', '«вэриаблз»', 'remove.variables'],
      ['Идут мутации', 'useIsMutating', '«из мьютейтинг»', 'индикатор'],
      ['Серверная проверка', 'server validation', '«валидация»', 'ошибка от API'],
    ],

    summary: [
      ['Мутация', 'useMutation', ['`useMutation({ mutationFn })` описывает изменение.', '`mutate(x)` запускает по клику или отправке формы.', 'isPending, isError, error, как у запросов.']],
      ['Перезапрос', 'invalidate', ['`invalidateQueries({ queryKey })` в onSuccess.', 'Список на экране загрузится заново.', 'Поле очищают в `mutate(x, { onSuccess })`.']],
      ['Ответ в кэш', 'setQueryData', ['Сервер вернул объект: кладём его сами.', '`setQueryData(key, (old) => …)`.', 'Без лишнего GET.']],
      ['Связанные ключи', 'keys', ['Все экраны с изменёнными данными: все их ключи.', '`["products"]` задевает и `["products", 5]`.', '`useIsMutating()`: сколько изменений идёт.']],
      ['Оптимистично', 'optimistic', ['onMutate: cancelQueries, снимок, setQueryData.', 'onError: вернуть снимок из context.', 'onSettled: invalidate после успеха и ошибки.']],
      ['Интерфейс', 'UX', ['Кнопка disabled, пока isPending.', 'Ошибку сервера показываем текстом.', '`mutate` только по событию, не в теле компонента.']],
    ],
    exceptions: [
      'После мутации кэш сам не обновится: нужен invalidate или setQueryData.',
      'Забыли связанный ключ (stats): счётчик устарел.',
      'Без снимка в onMutate нечем откатить.',
      'Без cancelQueries старый ответ затрёт оптимистичное изменение.',
      'mutate только по событию, не в теле компонента.',
      'Очищайте форму в onSuccess, а не сразу.',
      'onSettled вызывается и при успехе, и при ошибке.',
      'Мутации не кэшируются и не повторяются сами.',
      'invalidateQueries по префиксу задевает все похожие ключи.',
      'Учебный server.ts хранит данные в localStorage: очистите его, чтобы начать заново.',
    ],
  };
})();
