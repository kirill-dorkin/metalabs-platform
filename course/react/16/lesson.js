/* React #16. Мутации и инвалидация кэша
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (изменение заказа и табло), у каждой темы вопрос до объяснения и действие после.
   Свой вид «мутация и кэш» оставлен в теме обновления кэша. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'const add = useMutation({\n  mutationFn: addItem,\n  onSuccess: () => qc.invalidateQueries({ queryKey: ["items"] }),\n});\nconst remove = useMutation({\n  mutationFn: deleteItem,\n  onMutate: async (id) => {\n    await qc.cancelQueries({ queryKey: ["items"] });\n    const prev = qc.getQueryData<Item[]>(["items"]);\n    qc.setQueryData<Item[]>(["items"], (old) =>\n      old?.filter((i) => i.id !== id));\n    return { prev };\n  },\n  onError: (_e, _id, ctx) => qc.setQueryData(["items"], ctx?.prev),\n  onSettled: () => qc.invalidateQueries({ queryKey: ["items"] }),\n});';
  // ev: [дорожка, текст]: comp — интерфейс, store — кэш, net — сервер
  const M = [
    { line: [1, 2], ev: [['comp', 'add.mutate("Сыр") · isPending']], cache: ['Хлеб', 'Молоко'], fresh: 'fresh', ui: ['Хлеб', 'Молоко'], busy: true,
      say: 'Клик «Добавить»: `mutate` вызывает mutationFn (`qc` — это `useQueryClient()`). Пока идёт запрос — isPending, кнопку выключаем.', term: 'mutation — изменение на сервере' },
    { line: [2], ev: [['comp', 'add.mutate("Сыр")'], ['net', 'POST /items · 200']], cache: ['Хлеб', 'Молоко'], fresh: 'fresh', ui: ['Хлеб', 'Молоко'], busy: true,
      say: 'Сервер сохранил «Сыр». Но кэш об этом не знает — на экране всё ещё два товара.', term: 'server write' },
    { line: [3], ev: [['net', 'POST /items · 200'], ['store', 'invalidateQueries(["items"]) → устарело']], cache: ['Хлеб', 'Молоко'], fresh: 'stale', ui: ['Хлеб', 'Молоко'],
      say: 'onSuccess: `invalidateQueries` помечает список устаревшим. Раз его кто-то смотрит — React Query сразу перезапросит.', term: 'invalidation — «устарело»' },
    { line: [3], ev: [['store', 'invalidateQueries(["items"])'], ['net', 'GET /items · 200'], ['comp', 'список обновился']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'],
      say: 'Пришёл свежий список — экран обновился. Надёжно: показываем то, что реально на сервере. Цена — один лишний GET.', term: 'refetch' },
    { line: [7, 8, 9, 10, 11, 12], ev: [['comp', 'remove.mutate(2)'], ['store', 'снимок prev · убрали Молоко из кэша']], cache: ['Хлеб', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Сыр'], ghost: 'Молоко',
      say: 'Оптимистично: onMutate убирает строку из кэша СРАЗУ, ещё до ответа сервера, и сохраняет снимок. Интерфейс мгновенный.', term: 'optimistic update' },
    { line: [14], ev: [['store', 'убрали Молоко'], ['net', 'DELETE /items/2 · ошибка'], ['store', 'onError → вернули снимок']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'], back: 'Молоко',
      say: 'Сервер отказал — onError возвращает снимок. Строка вернулась, пользователь видит правду (и сообщение об ошибке).', term: 'rollback — откат' },
    { line: [15], ev: [['store', 'onSettled → invalidate'], ['net', 'GET /items · 200']], cache: ['Хлеб', 'Молоко', 'Сыр'], fresh: 'fresh', ui: ['Хлеб', 'Молоко', 'Сыр'],
      say: 'onSettled — и после успеха, и после ошибки: сверяемся с сервером ещё раз. Кэш точно совпадает с базой.', term: 'onSettled' },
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

Админка магазина на TanStack Query: список товаров и статистика с сервера, добавление с проверкой на сервере, изменение цены с записью ответа в кэш, оптимистичное удаление с откатом при отказе сервера, индикатор «сохраняем» и проверка, что всё сохранилось после F5.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. src/server.ts — учебный сервер, его не меняем.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• два запроса: товары и статистика;
• useMutation для добавления, инвалидация обоих ключей;
• ошибки сервера и isPending;
• setQueryData из ответа, оптимистичное удаление и откат;
• useIsMutating и проверка после F5.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Изменить данные на сервере через useMutation', 'mutation', '`mutate()` по клику, `onSuccess` обновляет кэш, статусы готовы'],
        ['Обновить кэш после мутации', 'ways', 'invalidate перезапросит, setQueryData положит ответ, или оптимистично'],
        ['Найти запросы, которые устарели после изменения', 'keys', 'Несколько ключей и префикс: обновятся все экраны с изменением'],
      ],
    },
    end: {
      next: 'React #17: командный хакатон, старт проекта команды.',
    },

    // «Без кода» (шаблон движка scene): изменение заказа уходит на кухню, табло потом перечитывают; мутация так же
    scene: { main: { steps: [{ art: 'form', label: 'Изменение', title: 'ЗАКАЗ', rows: [['Добавить', 'Сыр'], ['Стол', '4'], ['Кому', 'на кухню']], edit: 1, say: 'Гость добавил в заказ сыр. Изменение уходит на кухню, а не правится на табло вручную.' }, { art: 'board', label: 'Табло обновили', screen: true, title: 'ЗАКАЗ 4', rows: [['Латте', '1'], ['Сыр', '1']], say: 'Кухня приняла изменение, и табло заказа перечитали. Теперь на нём то, что на кухне.' }, { art: 'editor', label: 'TanStack Query', ok: true, lines: ['add.mutate("Сыр");', '// onSuccess: invalidate'], bad: [1, 0, 10], tip: 'изменение', say: 'useMutation отправляет изменение на сервер, а после успеха помечает нужные данные в кэше устаревшими.' }], sum: 'Изменение уходит на сервер, а кэш потом обновляют по ключу.', term: 'mutation — изменение данных' } },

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
      { self: 'Тема урока: изменение данных на сервере. Отправляем изменение через useMutation, обновляем кэш тремя способами и находим все запросы, которые устарели.\n\nНа обложке три умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух три пункта. В React #15 данные только читали. Сегодня их меняем, и кэш должен об этом узнать.' },
      { self: 'Разминка по уроку React #15: пока данные свежие, React Query берёт их из кэша без запроса. Даже если на сервере уже что-то поменялось.\n\nСегодня научим кэш узнавать об изменениях.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>кэш</em>', lead: 'Урок React #15: свежие данные.', minutes: 2,
        code: 'useQuery({ queryKey: ["items"], queryFn: getItems,\n  staleTime: 60_000 });\n\n// добавили товар на сервере (POST)\n// и вернулись к списку через 10 секунд',
        question: 'Что увидим?', choices: ['Новый товар', 'Старый список из кэша', 'Ошибку', 'Пустой список'], correct: 1,
        explain: 'Данные ещё свежие (минута не прошла), и запроса нет. Кэш не знает, что на сервере добавили товар.', notes: 'Голосование.' },
      { self: 'Разминка по уроку React #6: форму отправляют через onSubmit, первой строкой preventDefault, иначе страница перезагрузится.\n\nСегодня такая форма будет отправлять данные на сервер через мутацию.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>отправку формы</em>', lead: 'Урок React #6: onSubmit.', minutes: 2,
        code: 'function submit(e: React.FormEvent) {\n  ___;\n  add.mutate(title);\n}', question: 'Что первой строкой?',
        choices: ['e.preventDefault()', 'setTitle("")', 'return', 'e.stopPropagation()'], correct: 0,
        explain: 'Без preventDefault браузер перезагрузит страницу, и запрос оборвётся вместе с состоянием.', notes: 'Голосование.' },
      { self: 'Мутация похожа на изменение заказа: гость добавил сыр, изменение ушло на кухню, а табло заказа потом перечитали.\n\nuseMutation отправляет изменение на сервер. После успеха нужные данные в кэше помечают устаревшими, и они загружаются заново.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Мутация: <em>изменить и обновить кэш</em>',
        lead: 'Как изменение заказа и табло.', minutes: 2, notes: 'Без кода. Спросите: «если правят табло, а кухне не сказали, что приготовят?» Старый заказ.' },
      { self: 'useMutation описывает изменение: mutationFn отправляет его на сервер. Запускают по событию через mutate: клик, отправка формы.\n\nСтатусы такие же, как у запросов: isPending, isError, error.\n\nonSuccess в useMutation обновляет кэш. onSuccess в самом mutate отвечает за форму, например очищает поле.',
        id: 'mutation', focus: [[10, 11], [13, 13], [5, 7]], type: 'theory', tag: 'тема 1 из 3', section: 'Мутация', title: 'useMutation: <em>изменить</em>',
        lead: 'Отправить изменение и узнать результат.', minutes: 3, file: 'AddItem.tsx',
        code: 'const queryClient = useQueryClient();\n\nconst add = useMutation({\n  mutationFn: addItem,   // (title) => Promise<Item>\n  onSuccess: () => {\n    queryClient.invalidateQueries({ queryKey: ["items"] });\n  },\n});\n\nadd.mutate("Сыр");   // запустить по клику\nadd.mutate("Сыр", { onSuccess: () => setTitle("") });\n\nadd.isPending;  add.isError;  add.error;',
        items: [['mutate', 'Запуск по событию: клик, отправка формы.', 'trigger — запуск'], ['Статусы', 'isPending, isError, как у запросов.', 'mutation state — статус мутации'], ['Два onSuccess', 'В useMutation обновить кэш, в mutate очистить форму.', 'callbacks — колбэки']],
        notes: 'Пока isPending, кнопку «Добавить» выключают: не будет двойной отправки.' },
      { self: 'Попробуйте сами: форма добавляет заметку на сервер.', type: 'try', tag: 'пропуски', section: 'Мутация', title: 'Добавьте <em>заметку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// добавить заметку:\n//   на сервер отправляет addNote\n//   запуск по кнопке\n//   пока отправляем, кнопка выключена']],
        file: 'Notes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const add = useMutation({ mutationFn: ___ });\n\n<button disabled={add.___}\n  onClick={() => add.___("Купить хлеб")}>\n  Добавить\n</button>',
        answer: 'const add = useMutation({ mutationFn: addNote });\n\n<button disabled={add.isPending}\n  onClick={() => add.mutate("Купить хлеб")}>\n  Добавить\n</button>',
        lines: [['mutationFn: addNote', 'функция, которая отправляет заметку.'], ['add.isPending', 'идёт отправка: кнопка выключена.'], ['add.mutate(…)', 'запуск по клику.']],
        notes: 'Доп. вопрос: «а список заметок обновится сам?» Нет: нужен onSuccess с invalidate.' },
      { self: 'Проверьте себя до объяснения: товар добавили через useMutation без onSuccess. Что покажет список, если staleTime минута?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Кэш', title: 'Мутация <em>без onSuccess</em>', lead: 'staleTime минута.', minutes: 2,
        question: 'Что покажет список после добавления?', choices: ['Старый список: кэш не знает об изменении', 'Новый товар', 'Ошибку', 'Пустой список'],
        correct: 0, explain: 'Мутация изменила сервер, но кэш об этом не знает: данные для него ещё свежие. Кэш нужно обновить одним из трёх способов.',
        notes: 'Голосование до объяснения.' },
      { self: 'Три способа обновить кэш после мутации.\n\nПерезапросить: invalidateQueries помечает данные устаревшими, и они загрузятся заново. Просто и надёжно, это способ по умолчанию.\n\nПоложить ответ сервера: setQueryData кладёт обновлённый объект в кэш без нового запроса.\n\nОптимистично: показать изменение до ответа сервера, а при ошибке вернуть как было. Для лайков, галочек, удаления.',
        id: 'ways', focus: [[1, 3], [5, 8], [10, 13]], type: 'theory', tag: 'тема 2 из 3', section: 'Кэш', title: 'Три способа <em>обновить</em> кэш',
        lead: 'Перезапросить, положить ответ, оптимистично.', minutes: 3, file: 'Items.tsx',
        code: '// 1. перезапросить: просто и надёжно\nonSuccess: () =>\n  queryClient.invalidateQueries({ queryKey: ["items"] }),\n\n// 2. ответ сервера сразу в кэш, без GET\nonSuccess: (updated) =>\n  queryClient.setQueryData<Item[]>(["items"], (old) =>\n    old?.map((i) => (i.id === updated.id ? updated : i))),\n\n// 3. оптимистично: до ответа, с откатом при ошибке\nonMutate: … снимок и setQueryData …,\nonError: (_e, _v, ctx) => … вернуть ctx.prev …,\nonSettled: () => … invalidateQueries …,',
        items: [['invalidate', 'По умолчанию: правда с сервера ценой лишнего запроса.', 'refetch — перезапрос'], ['setQueryData', 'Сервер вернул объект: кладём его в кэш.', 'direct update — прямое обновление'], ['Оптимистично', 'Лайки, галочки, удаление: мгновенно, с откатом.', 'optimistic — оптимистичное']],
        notes: 'Оптимистичное обновление подробно в совместной практике: удаление из списка покупок.' },
      { self: 'Пройдите по шагам: интерфейс, кэш и сервер во время мутации. Три способа обновить кэш один за другим: перезапросить, положить ответ сервера, оптимистично с откатом.', type: 'mutation', tag: 'схема', section: 'Кэш', title: 'Мутация и <em>кэш</em>', lead: 'Нажимайте «Следующий шаг»: интерфейс, кэш и сервер.', minutes: 3, steps: M.length, notes: 'Три способа обновить кэш: invalidate (шаги 3–4), setQueryData (теория дальше), оптимистично (шаги 5–7).' },
      { self: 'Проверьте себя: лайк должен появиться мгновенно, ещё до ответа сервера. Какой способ выбрать?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Кэш', title: 'Лайк <em>мгновенно</em>', lead: 'До ответа сервера.', minutes: 2, question: 'Какой способ для лайка?',
        choices: ['Оптимистичное обновление с откатом', 'invalidateQueries', 'setQueryData после ответа', 'Перезагрузить страницу'], correct: 0,
        explain: 'Только оптимистичное показывает изменение до ответа. Если сервер откажет, лайк вернётся как был.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: новый товар появился в списке, а в статистике «Всего товаров» осталось старое число. Почему?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Ключи', title: 'Статистика <em>отстала</em>', lead: 'Список новый, число старое.', minutes: 2,
        code: 'onSuccess: () => {\n  queryClient.invalidateQueries({ queryKey: ["products"] });\n}', question: 'Почему статистика старая?',
        choices: ['Обновили только ["products"], а ["stats"] нет', 'Ошибка сервера', 'Мало staleTime', 'Нужен retry'], correct: 0,
        explain: 'Изменение видно на двух экранах, а устаревшим пометили только один ключ. Надо обновить все запросы, которые оно задело.',
        notes: 'Голосование до объяснения.' },
      { self: 'После изменения думают: какие экраны его покажут? Устаревшими помечают все их ключи: список и статистику.\n\nКлюч работает как префикс: ["products"] пометит и ["products", "audio"], и ["products", 5].\n\nuseIsMutating говорит, сколько мутаций идёт сейчас: для общего значка «сохраняем…».',
        id: 'keys', focus: [[2, 6], [8, 10], [12, 13]], type: 'theory', tag: 'тема 3 из 3', section: 'Ключи', title: 'Что <em>инвалидировать</em>',
        lead: 'Все экраны, которые покажут изменение.', minutes: 3, file: 'Products.tsx',
        code: 'const qc = useQueryClient();\n// новый товар меняет и список, и статистику\nonSuccess: () => {\n  qc.invalidateQueries({ queryKey: ["products"] });\n  qc.invalidateQueries({ queryKey: ["stats"] });\n}\n\n// ключ-префикс: все ["products", …] сразу\nqc.invalidateQueries({ queryKey: ["products"] });\n// ["products"], ["products", "audio"], ["products", 5]\n\n// сколько мутаций идёт: для индикатора\nconst saving = useIsMutating();',
        items: [['Несколько ключей', 'Какие экраны покажут изменение: все их ключи.', 'related queries — связанные запросы'], ['Префикс', 'Начало ключа помечает все его варианты.', 'partial match — по началу'], ['useIsMutating', 'Общий значок «сохраняем…».', 'global indicator — общий индикатор']],
        notes: 'Ключи удобно собирать в одном месте: объект keys с функциями, чтобы не опечататься.' },
      { self: 'Проверьте себя: вызвали invalidateQueries с ключом ["products"]. Какие запросы устареют?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Ключи', title: 'Ключ <em>как префикс</em>', lead: 'invalidateQueries(["products"]).', minutes: 2, question: 'Какие запросы устареют?',
        choices: ['Все, чей ключ начинается с "products"', 'Только ["products"]', 'Все запросы приложения', 'Никакие'], correct: 0,
        explain: 'Ключ сравнивается по началу: ["products", "audio"] и ["products", 5] тоже устареют.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим ключи и запросы в Devtools.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какие ключи устарели после изменения?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список покупок</em>',
        lead: 'Добавить, ошибка, отметить через setQueryData, удалить оптимистично.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Дальше командный хакатон.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: заметки. Добавить, показать ошибку сервера, закрепить, переименовать и удалить.\n\nПосле каждого шага смотрите кэш в Devtools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>заметки</em>',
        lead: 'Добавить, ошибка сервера, закрепить, переименовать, удалить.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Добавили, а не видно', problem: 'Добавили товар — сервер сохранил, а список на странице старый.', ask: 'Что нужно сообщить кэшу?', bad: 'useMutation({ mutationFn: addItem });\n// сервер сохранил, список старый', good: 'useMutation({\n  mutationFn: addItem,\n  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] }),\n});', why: 'Кэш не знает об изменениях на сервере — сообщите ему.' },
      { title: 'Счётчик не обновился', problem: 'Список обновился, а счётчик статистики старый.', ask: 'Какие ещё запросы показывают эти данные?', bad: 'onSuccess: () =>\n  queryClient.invalidateQueries({ queryKey: ["products"] })\n// а ["stats"] — старый', good: 'invalidate(["products"]);\ninvalidate(["stats"]);', why: 'Инвалидируйте все запросы, которые показывают изменённые данные.' },
      { title: 'Нечем откатить', problem: 'Удаление не прошло, а строку нечем вернуть на место.', ask: 'Что сохранить до оптимистичного изменения?', bad: 'onMutate: (id) => {\n  queryClient.setQueryData(["items"], …);\n}', good: 'onMutate: async (id) => {\n  await queryClient.cancelQueries(…);\n  const prev = queryClient.getQueryData(["items"]);\n  …\n  return { prev };\n}', why: 'Без снимка onError не вернёт строку на место.' },
      { title: 'Старый ответ перетёр', problem: 'Оптимистично удалили строку, а через секунду она вернулась.', ask: 'Какой запрос перетёр изменение?', bad: 'onMutate: (id) => {\n  // без cancelQueries\n  setQueryData(…);\n}', good: 'await queryClient.cancelQueries({ queryKey: ["items"] });', why: 'Запрос в полёте может вернуться позже и затереть оптимистичное изменение.' },
      { title: 'Мутация в рендере', problem: 'Открыли список — и запросы на добавление пошли без конца.', ask: 'Где вызывается mutate?', bad: 'function List() {\n  add.mutate("Сыр");\n  …\n}', good: '<button onClick={() => add.mutate("Сыр")}>', why: 'mutate — только по событию. В рендере — бесконечные запросы.' },
      { title: 'Форма не очищается', problem: 'Сервер не принял товар, а поле уже очистилось, и текст потерян.', ask: 'Когда очищать форму?', bad: 'add.mutate(title);\nsetTitle("");   // очистили даже при ошибке', good: 'add.mutate(title, {\n  onSuccess: () => setTitle(""),\n});', why: 'Очищать — только когда сервер принял. Иначе текст потерян.' },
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
      ['Переменные мутации', 'variables', '«вэриаблз»', 'что отправили'],
      ['Идут мутации', 'useIsMutating', '«из мьютейтинг»', 'индикатор'],
      ['Серверная проверка', 'server validation', '«валидация»', 'ошибка от API'],
    ],

    summary: [
      ['Мутация', 'useMutation', ['`useMutation({ mutationFn, onSuccess })`.', '`mutate(vars)` — по событию.', 'isPending, isError, variables.']],
      ['Перезапрос', 'invalidate', ['`invalidateQueries({ queryKey })`.', 'Активные — перезапрос сразу.', 'Все связанные ключи.']],
      ['Ответ в кэш', 'setQueryData', ['Сервер вернул объект — кладём сами.', '`setQueryData(key, (old) => …)`.', 'Без лишнего GET.']],
      ['Оптимистично', 'optimistic', ['onMutate: cancel, снимок, setQueryData.', 'onError: вернуть снимок.', 'onSettled: invalidate.']],
      ['Колбэки', 'callbacks', ['В useMutation — про кэш.', 'В mutate(x, {…}) — про форму.', 'onSettled — всегда.']],
      ['Интерфейс', 'UX', ['Кнопка disabled при isPending.', 'Ошибка сервера — текстом.', 'useIsMutating — общий индикатор.']],
    ],
    exceptions: [
      'После мутации кэш сам не обновится — invalidate или setQueryData.',
      'Забыли связанный ключ (stats) — счётчик устарел.',
      'Без снимка в onMutate нечем откатить.',
      'Без cancelQueries старый ответ затрёт оптимистичное изменение.',
      'mutate только по событию, не в рендере.',
      'Очищайте форму в onSuccess, а не сразу.',
      'onSettled вызывается и при успехе, и при ошибке.',
      'Мутации не кэшируются и не повторяются сами.',
      'invalidateQueries по префиксу задевает все похожие ключи.',
      'Учебный server.ts хранит данные в localStorage — очистите его, чтобы начать заново.',
    ],
  };
})();
