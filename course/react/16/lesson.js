/* React #16. Мутации и инвалидация кэша */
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
    track: 'react', n: 16, title: 'Мутации и инвалидация кэша',
    methods: ['useMutation', 'useQuery', 'useQueryClient', 'useIsMutating', 'invalidateQueries', 'setQueryData', 'getQueryData', 'cancelQueries', 'mutate'],
    materials: {
      joint: { title: 'Вместе: список покупок с сервером', files: ['src/App.tsx', 'src/server.ts', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: заметки с сервером', files: ['src/App.tsx', 'src/server.ts', 'src/main.tsx', 'package.json'] },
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
      h1: 'Изменить на сервере<br><span>и в кэше</span>',
      sub: 'Добавить, изменить, удалить — через useMutation. А потом обновить кэш: перезапросом, ответом сервера или сразу, оптимистично.',
      pills: ['useMutation', 'mutate', 'invalidateQueries', 'setQueryData', 'onMutate', 'откат'],
      console: [['add.isPending', 'true', 'boolean'], ['POST /items', '200', 'number'], ['invalidate', '→ GET', 'string'], ['onError', 'откат', 'error']],
      input: 'add.mutate("Сыр")',
      caption: 'mutations',
    },
    end: {
      h1: 'Сервер изменили —<br><em>кэш обновили.</em>',
      p: 'useMutation отправляет изменение. После успеха кэш нужно обновить: invalidateQueries перезапросит, setQueryData положит ответ сам, а onMutate покажет результат сразу и откатит при ошибке.',
      tags: ['useMutation({ mutationFn, onSuccess })', 'invalidateQueries({ queryKey })', 'setQueryData(key, fn)', 'onMutate → snapshot', 'onError → rollback'],
      next: 'командный хакатон: старт проекта команды.',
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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['mutate без onSuccess', 'сервер изменился, экран — нет', 'error'], ['invalidateQueries', 'перезапрос активных', 'element'], ['setQueryData(ответ)', 'без лишнего GET', 'boolean'], ['onMutate без снимка', 'нечем откатить', 'error'],
          ['ошибка в mutationFn', 'isError, onError', 'error'], ['onSettled', 'после успеха И ошибки', 'boolean'], ['mutate в рендере', '✗ запросы без конца', 'error'], ['mutation.variables', 'что отправили', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #16. useQuery читает. Сегодня — меняем: добавить, изменить, удалить. Сервер — учебный server.ts: задержка, хранение, лог каждого запроса. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>кэш</em>', lead: 'React #15.', minutes: 2,
        code: 'useQuery({ queryKey: ["items"], queryFn: getItems,\n  staleTime: 60_000 });\n\n// добавили товар на сервере (POST)\n// и вернулись к списку через 10 секунд', question: 'Что увидим?', choices: ['новый товар', 'старый список из кэша', 'ошибку', 'пустой список'], correct: 1,
        explain: 'Кэш свежий ещё 50 секунд — React Query не знает, что сервер изменился. После мутации кэш надо обновить самим. Сегодня — три способа.', notes: 'Это и есть проблема урока.' },
      { type: 'theory', tag: 'useMutation', section: 'Мутации', title: 'useMutation — <em>изменить</em>', lead: 'Как useQuery, но для POST, PATCH, DELETE. Запускается вручную.', minutes: 5,
        code: 'const queryClient = useQueryClient();\n\nconst add = useMutation({\n  mutationFn: addItem,                  // (title) => Promise<Item>\n  onSuccess: () => {\n    queryClient.invalidateQueries({ queryKey: ["items"] });\n  },\n});\n\nadd.mutate("Сыр");                       // запустить\nadd.mutate("Сыр", { onSuccess: () => setTitle("") });   // + колбэк вызова\n\nadd.isPending;  add.isError;  add.error;  add.variables;',
        items: [['mutate', 'Запуск по событию — клик, отправка формы.', 'trigger'], ['Статусы', 'isPending, isError — как у запросов.', 'mutation state'], ['Два onSuccess', 'В useMutation — кэш. В mutate — форма.', 'callbacks']],
        notes: 'Мутация НЕ кэшируется и не запускается сама — только mutate.' },
      { type: 'mutation', tag: 'схема', section: 'Мутации', title: 'Мутация и <em>кэш</em>', lead: 'Нажимайте «Следующий шаг»: интерфейс, кэш и сервер.', minutes: 6, steps: M.length, notes: 'Три способа обновить кэш: invalidate (шаги 3–4), setQueryData (теория дальше), оптимистично (шаги 5–7).' },
      { type: 'theory', tag: 'три способа', section: 'Обновить кэш', title: 'Три способа <em>обновить</em> кэш', lead: 'Выбирайте по ситуации.', minutes: 5,
        code: '// 1. Перезапросить — просто и надёжно\nonSuccess: () => queryClient.invalidateQueries({ queryKey: ["items"] })\n\n// 2. Ответ сервера — сразу в кэш, без GET\nonSuccess: (updated) =>\n  queryClient.setQueryData<Item[]>(["items"],\n    (old) => old?.map((i) => (i.id === updated.id ? updated : i)))\n\n// 3. Оптимистично — до ответа, с откатом\nonMutate: async (id) => { …снимок, setQueryData…; return { prev }; },\nonError: (_e, _id, ctx) => queryClient.setQueryData(["items"], ctx?.prev),\nonSettled: () => queryClient.invalidateQueries({ queryKey: ["items"] }),',
        items: [['invalidate', 'По умолчанию. Плюс — правда. Минус — лишний запрос.', 'refetch'], ['setQueryData', 'Сервер вернул объект — используем его.', 'direct update'], ['Оптимистично', 'Лайки, галочки, удаление — мгновенно.', 'optimistic']],
        notes: 'Начинайте с invalidate. Оптимистично — где важна скорость отклика.' },
      { type: 'theory', tag: 'ключи', section: 'Обновить кэш', title: 'Что <em>инвалидировать</em>', lead: 'Одно изменение может задеть несколько запросов.', minutes: 3,
        code: '// новый товар меняет и список, и статистику\nonSuccess: () => {\n  queryClient.invalidateQueries({ queryKey: ["products"] });\n  queryClient.invalidateQueries({ queryKey: ["stats"] });\n}\n\n// ключ-префикс: все ["products", …] сразу\nqueryClient.invalidateQueries({ queryKey: ["products"] });\n// → ["products"], ["products", "audio"], ["products", 5]\n\n// сколько мутаций идёт — для индикатора\nconst saving = useIsMutating();',
        items: [['Несколько ключей', 'Думайте: какие экраны покажут изменение?', 'related queries'], ['Префикс', 'Инвалидация по началу ключа — все варианты.', 'partial match'], ['useIsMutating', 'Общий индикатор «сохраняем…».', 'global state']],
        notes: 'Типичный баг: обновили список, забыли счётчик в шапке.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: mutate без onSuccess, onMutate без снимка.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки с мутациями.', minutes: 4, notes: 'Лог сервера в консоли показывает, сколько запросов ушло.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>список покупок</em>', lead: 'Добавить, ошибка, отметить через setQueryData, удалить оптимистично.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>заметки</em>', lead: 'Добавить, ошибка сервера, закрепить, переименовать, удалить.', minutes: 15, notes: 'Спрашивайте: «какой способ обновить кэш здесь лучше?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: добавление и удаление. Следующий урок — командный хакатон.' },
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
