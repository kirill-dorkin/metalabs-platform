/* React #12. Redux в компонентах
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (касса и своё уведомление), у каждой темы вопрос до объяснения и действие после.
   Свой вид «кто перерисуется» оставлен в первой теме. Задания практики и домашнее задание прежние. */
(() => {
  const CODE = 'function Header() {\n  const count = useAppSelector(selectCount);\n  return <span>🛒 {count}</span>;\n}\nfunction Menu() {\n  const dispatch = useAppDispatch();\n  return <button onClick={() => dispatch(add(latte))}>+</button>;\n}\nfunction Cart() {\n  const total = useAppSelector(selectTotal);\n  const lines = useAppSelector(selectLines);\n  return <p>Итого: {total}</p>;\n}\nconst selectLines = createSelector([selectItems], (items) =>\n  items.map((i) => i.title + " × " + i.qty));';
  // c: [Header, Menu, Cart] — [было, стало, решение r/s/n]
  const U = [
    { line: [2, 10, 11], action: null, state: '{ items: [], promo: null }',
      c: [['—', '0', 'r'], ['—', 'нет селектора', 'n'], ['—', 'итого 0', 'r']],
      say: 'Первый показ: каждый `useAppSelector` прочитал свой кусок стора и подписался на изменения.', term: 'useSelector — подписка на кусок стора' },
    { line: [6, 7], action: 'add(latte)', state: '{ items: [], promo: null }',
      c: [['0', '…', 'n'], ['—', 'отправил', 'd'], ['итого 0', '…', 'n']],
      say: 'Клик в Menu: `dispatch(add(latte))`. Menu ничего не читает из стора — он только отправляет.', term: 'useDispatch — отправить действие' },
    { line: [2, 10], action: 'add(latte)', state: '{ items: [Латте×1], promo: null }',
      c: [['0', '1', 'r'], ['—', 'нет селектора', 'n'], ['итого 0', 'итого 250', 'r']],
      say: 'Стор изменился. Каждый селектор пересчитан и сравнён с прошлым (===). У Header и Cart значения новые → перерисовка. Menu не тронут.', term: 'selector comparison' },
    { line: [2, 10], action: 'applyPromo("KOFE10")', state: '{ items: [Латте×1], promo: "KOFE10" }',
      c: [['1', '1', 's'], ['—', 'нет селектора', 'n'], ['итого 250', 'итого 225', 'r']],
      say: 'Промокод: count остался 1 — Header пропущен. Total изменился — Cart перерисован. Каждый компонент обновляется только от «своих» данных.', term: 'fine-grained updates' },
    { line: [14, 15], action: 'applyPromo("KOFE10")', state: 'items не менялись', bad: true,
      c: [['1', '1', 's'], ['—', 'нет селектора', 'n'], ['[…]', 'новый […]', 'r']],
      say: 'Ловушка: селектор с `map` без createSelector каждый раз создаёт НОВЫЙ массив → «изменилось» → лишняя перерисовка и предупреждение в консоли.', term: 'new reference ⚠' },
    { line: [14, 15], action: 'applyPromo("KOFE10")', state: 'items не менялись',
      c: [['1', '1', 's'], ['—', 'нет селектора', 'n'], ['[…]', 'тот же […]', 's']],
      say: '`createSelector` запоминает: вход (items) тот же → вернёт тот же массив. Сравнение === прошло — перерисовки нет.', term: 'createSelector — мемоизация' },
  ];
  const COMP = ['Header', 'Menu', 'Cart'];
  const DEC = { r: 'перерисован', s: 'пропущен', n: '—', d: 'dispatch' };

  window.LESSON = {
    track: 'react', n: 12, title: 'Redux в компонентах', standard: 2,
    methods: ['useAppSelector', 'useAppDispatch', 'useSelector', 'useDispatch', 'createSelector', 'dispatch', 'withTypes', 'useState'],
    materials: {
      joint: { title: 'Практика: кофейня на Redux', files: ['src/App.tsx', 'src/cartSlice.ts', 'src/store.ts', 'src/main.tsx'] },
      solo: { title: 'Дополнительно: задачи на Redux', files: ['src/App.tsx', 'src/todosSlice.ts', 'src/store.ts', 'src/main.tsx'] },
      homework: { title: 'Домашнее задание: корзина на Redux', files: ['src/App.tsx', 'src/cartSlice.ts', 'src/store.ts', 'src/main.tsx'] },
    },
    platform: {
      homework: `«Корзина на Redux»

Подключаем стор магазина из прошлого урока к React: каталог, шапка с именем и значком, вход и выход, корзина со строками и итогом, скидка на товар, оформление и сохранение корзины после F5. Срезы и стор уже готовы — пишем компоненты, хуки и пару новых редьюсеров.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. ТЗ — в src/App.tsx. Логгер в консоли показывает каждое действие.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• типизированные хуки useAppSelector и useAppDispatch;
• каталог, шапка, вход: форма — useState, имя — в сторе;
• корзина с createSelector, кнопка «−» (новый редьюсер);
• скидка на товар — корзина пересчитывается сама;
• оформить, выход очищает корзину, сохранение в localStorage.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Подключить стор к компонентам', 'provider', '`<Provider store>`, `useAppSelector` читает, `useAppDispatch` шлёт'],
        ['Разделить данные между стором и useState', 'where', 'В стор то, что нужно многим; поля формы и окна в useState'],
        ['Запомнить расчёт селектора через createSelector', 'memo', 'Тот же массив, пока входы те же: нет лишних перерисовок'],
        ['Найти действие и изменения в Redux DevTools', 'devtools', 'Список действий, payload, Diff и путешествие во времени'],
      ],
    },
    end: {
      next: 'React #13: асинхронность в Redux, загрузка данных через createAsyncThunk.',
    },

    // «Без кода» (шаблон движка scene): все данные в кассе, официант получает уведомление только о своём столе
    scene: { main: { steps: [{ art: 'board', label: 'Касса', screen: true, title: 'КАССА', rows: [['Латте', '2'], ['Чай', '1'], ['Итого', '620']], say: 'В кассе все данные кофейни: заказы, суммы, столы. Касса одна на всех.' }, { art: 'phone', label: 'Своё уведомление', hello: 'Стол 4', text: 'Латте готов', from: 200, to: 200, say: 'Официант подписан только на свой стол. Поменялось что-то у стола 4, и уведомление пришло ему одному.' }, { art: 'editor', label: 'React Redux', ok: true, lines: ['const n = useAppSelector(', '  selectCount);'], bad: [1, 10, 24], tip: 'только своё', say: 'useAppSelector так же: компонент читает свою часть стора и перерисуется, только когда она изменилась.' }], sum: 'Компонент берёт из стора свою часть и обновляется только из-за неё.', term: 'selector — выбор своей части' } },

    views: {
      // useSelector: кто перерисовался после действия
      selector(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, U.length - 1)), t = U[i];
        const card = (k) => {
          const [was, now, d] = t.c[k];
          return '<div class="us-card ' + d + '"><b>' + COMP[k] + '</b><div class="us-vals"><code>' + h.esc(was) + '</code><i>→</i><code>' + h.esc(now) + '</code></div><span>' + DEC[d] + '</span></div>';
        };
        return '<div class="pair us-pair"><div class="pane left"><div class="pane-heading"><span>App.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + U.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, U.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="us-store' + (t.bad ? ' bad' : '') + '"><div><span class="caps">действие</span><code>' + h.esc(t.action || '—') + '</code></div><div><span class="caps">стор</span><code>' + h.esc(t.state) + '</code></div></div>'
          + '<div class="us-cards">' + [0, 1, 2].map(card).join('') + '</div>'
          + (t.bad ? '<div class="us-warn">⚠ Selector returned a different result when called with the same parameters</div>' : '') + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: Redux в компонентах. Подключаем стор, решаем, что хранить в нём, а что в useState, запоминаем расчёты селекторов и ищем ошибки в Redux DevTools.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. В React #11 был стор без компонентов. Сегодня компоненты читают его и отправляют действия.' },
      { self: 'Разминка по уроку React #11: стор сообщает подписчикам о каждом отправленном действии, даже если состояние не изменилось.\n\nСегодня компоненты подписываются на стор через useAppSelector.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стор</em>', lead: 'Урок React #11: подписчики.', minutes: 2,
        code: 'store.subscribe(() => console.log("!"));\nstore.dispatch(add(latte));\nstore.dispatch({ type: "cart/oops" });',
        question: 'Сколько раз выведется «!»?', choices: ['0', '1', '2', '3'], correct: 2,
        explain: 'Подписчик срабатывает на каждое действие, даже незнакомое. Поэтому компоненту важно сравнивать свою часть и не перерисовываться зря.',
        notes: 'Голосование.' },
      { self: 'Разминка по урокам JS #13 и React #10: два массива с одинаковым содержимым это разные объекты, === даёт false.\n\nСегодня это объяснит лишние перерисовки от селекторов.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>===</em>', lead: 'Уроки JS #13 и React #10: сравнение ссылок.',
        minutes: 2, code: 'console.log([1, 2] === [1, 2]);', question: 'Что выведется?', choices: ['false', 'true', 'Ошибка', 'undefined'], correct: 0,
        explain: '=== у массивов сравнивает, тот же ли это объект. Два новых массива разные, даже с одинаковым содержимым.', notes: 'Голосование.' },
      { self: 'Redux в компонентах похож на кассу и уведомления: данные всех столов в кассе, а официант получает уведомление только о своём столе.\n\nКомпонент через useAppSelector читает свою часть стора и перерисовывается, только когда она изменилась.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Redux в компонентах: <em>каждому своё</em>',
        lead: 'Как уведомления о своём столе.', minutes: 2,
        notes: 'Без кода. Спросите: «что если официанту приходили бы уведомления обо всех столах?» Он бы бегал зря.' },
      { self: 'Provider кладёт стор в приложение, как провайдер контекста в React #9. Его ставят один раз в main.tsx.\n\nХуки с типами пишут один раз в hooks.ts: useAppSelector читает часть стора и подписывается на неё, useAppDispatch отдаёт dispatch.\n\nВ компоненте одна строка на чтение и одна на отправку действия.',
        id: 'provider', focus: [[1, 4], [11, 11], [12, 13]], type: 'theory', tag: 'тема 1 из 4', section: 'Подключение', title: 'Provider <em>и хуки</em>',
        lead: 'Стор в приложении, чтение и отправка.', minutes: 3, file: 'hooks.ts',
        code: '// main.tsx: один раз\n<Provider store={store}>\n  <App />\n</Provider>\n// hooks.ts: хуки с типами, один раз\nexport const useAppSelector =\n  useSelector.withTypes<RootState>();\nexport const useAppDispatch =\n  useDispatch.withTypes<AppDispatch>();\n// любой компонент\nconst count = useAppSelector(selectCount);\nconst dispatch = useAppDispatch();\n<button onClick={() => dispatch(add(latte))}>+</button>',
        items: [['Provider', 'Как провайдер контекста, но для стора.', 'react-redux — связка React и Redux'], ['useAppSelector', 'Читает часть стора и подписывается на неё.', 'selector hook — хук чтения'], ['useAppDispatch', 'Отдаёт dispatch, чтобы отправлять действия.', 'dispatch hook — хук отправки']],
        notes: 'Хуки с типами пишут один раз: дальше подсказки RootState во всех компонентах.' },
      { self: 'Попробуйте сами: значок корзины показывает сумму и умеет очищать корзину.', type: 'try', tag: 'пропуски', section: 'Подключение',
        title: 'Подключите <em>значок</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// значок корзины:\n//   сумма из селектора selectTotal\n//   кнопка шлёт действие clear()\n//   хуки с типами из hooks.ts']],
        file: 'CartBadge.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const total = ___(selectTotal);\nconst dispatch = ___();\n\n<button onClick={() => dispatch(___)}>\n  {total} сом ✕\n</button>',
        answer: 'const total = useAppSelector(selectTotal);\nconst dispatch = useAppDispatch();\n\n<button onClick={() => dispatch(clear())}>\n  {total} сом ✕\n</button>',
        lines: [['useAppSelector(selectTotal)', 'читает сумму и подписывается на неё.'], ['useAppDispatch()', 'функция отправки действий.'], ['dispatch(clear())', 'clear() создаёт действие, dispatch отправляет.']],
        notes: 'Доп. вопрос: «а dispatch(clear)?» Уйдёт функция, а не действие.' },
      { self: 'Пройдите по шагам: отправили действие, и каждый useAppSelector сравнивает старое значение с новым. Перерисуется только тот, у кого значение изменилось.\n\nСмотрите на последний шаг: селектор, который каждый раз возвращает новый массив.', id: 'selector', type: 'selector', tag: 'перерисовки', section: 'Подключение', title: 'Кто <em>перерисуется</em>?', lead: 'Нажимайте «Следующий шаг»: селекторы сравнивают старое и новое.', minutes: 3, steps: U.length, notes: 'Сравните с React #10: тот же принцип — сравнение ===. createSelector — как useMemo для стора.' },
      { self: 'Проверьте себя до объяснения: имя вошедшего пользователя нужно шапке, корзине и странице заказа. Где его хранить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Где хранить', title: 'Имя <em>пользователя</em>', lead: 'Нужно шапке, корзине и заказу.', minutes: 2,
        question: 'Где хранить имя вошедшего пользователя?', choices: ['В сторе', 'В useState формы входа', 'В props каждого компонента', 'В переменной модуля'],
        correct: 0, explain: 'Имя нужно многим компонентам на разных страницах: это общее состояние, ему место в сторе.', notes: 'Голосование до объяснения.' },
      { self: 'Стор не для всего. В стор кладут то, что нужно многим компонентам или должно пережить переход между страницами.\n\nПоля формы, открыто ли окно, наведение мыши остаются в useState компонента.\n\nРасчёты не хранят ни там, ни там: их считают селекторы.',
        id: 'where', focus: [[2, 3], [8, 9], null], type: 'theory', tag: 'тема 2 из 4', section: 'Где хранить', title: 'Стор или <em>useState</em>?',
        lead: 'Общее в стор, своё в компонент.', minutes: 3, file: 'LoginForm.tsx',
        code: 'function LoginForm() {\n  // ✓ локально: текст в поле нужен только форме\n  const [text, setText] = useState("");\n  const dispatch = useAppDispatch();\n\n  function submit(e: React.FormEvent) {\n    e.preventDefault();\n    // ✓ в стор: имя нужно шапке, корзине, заказу\n    dispatch(loggedIn(text));\n    setText("");\n  }\n  …\n}',
        items: [['В useState', 'Поля формы, открыто или закрыто, наведение.', 'local state — своё состояние'], ['В стор', 'Нужно многим или переживает страницы.', 'global state — общее состояние'], ['Расчёты', 'В селекторах, а не в состоянии.', 'derived — вычисляемое']],
        notes: 'Связь с React #9: то же правило было для контекста.' },
      { self: 'Проверьте себя: открыто ли меню-гамбургер на телефоне. Где это хранить?', type: 'quiz', vote: true, tag: 'проверка', section: 'Где хранить',
        title: 'Открыто <em>ли меню</em>?', lead: 'Меню-гамбургер в шапке.', minutes: 2, question: 'Где хранить, открыто ли меню в шапке?',
        choices: ['useState в шапке', 'В сторе', 'В localStorage', 'В адресе страницы'], correct: 0,
        explain: 'Это нужно одной шапке и не переживает страницы: хватит useState. В сторе оно только добавит действий.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: селектор каждый раз возвращает новый массив через map. useAppSelector сравнивает через ===. Что будет?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Память', title: 'Новый массив <em>каждый раз</em>', lead: 'Селектор с map.', minutes: 2,
        code: 'const selectLines = (s: RootState) =>\n  s.cart.map((l) => ({ ...l, title: "…" }));', question: 'Когда перерисуется компонент с этим селектором?',
        choices: ['На каждое действие: массив каждый раз новый', 'Только когда изменилась cart', 'Никогда', 'Ошибка'], correct: 0,
        explain: 'map делает новый массив, === даёт false, и компонент перерисуется на любое действие в сторе. Нужен селектор с памятью.',
        notes: 'Голосование до объяснения.' },
      { self: 'createSelector запоминает результат: пересчитывает, только если входы изменились. Иначе возвращает тот же массив, и === даёт true.\n\nВходы это простые селекторы: что из стора нужно для расчёта.\n\nДля числа или строки createSelector не нужен: они сравниваются по значению.',
        id: 'memo', focus: [[6, 7], [8, 9], [12, 13]], type: 'theory', tag: 'тема 3 из 4', section: 'Память', title: 'Селектор <em>с памятью</em>',
        lead: 'Тот же массив, пока входы те же.', minutes: 3, file: 'cartSlice.ts',
        code: '// ✗ новый массив на каждый вызов\nconst selectLines = (s: RootState) =>\n  s.cart.map((l) => ({ ...l, title: … }));\n\n// ✓ тот же массив, пока cart и products те же\nexport const selectLines = createSelector(\n  [(s: RootState) => s.cart, (s: RootState) => s.products],\n  (cart, products) => cart.map((l) => ({ ...l, title: … }))\n);\n\n// число или строка: можно без createSelector\nexport const selectCount = (s: RootState) =>\n  s.cart.length;',
        items: [['Входы', 'Массив простых селекторов: что берём из стора.', 'input selectors — входы'], ['Результат', 'Считается, только если входы изменились.', 'memoization — запоминание'], ['Когда не нужен', 'Число и строка сравниваются по значению.', 'primitive — простое значение']],
        notes: 'Связь с React #10: useMemo делает то же внутри компонента.' },
      { self: 'Проверьте себя: нужен ли createSelector для селектора s.cart.length?', type: 'quiz', vote: true, tag: 'проверка', section: 'Память',
        title: 'Число <em>с памятью</em>?', lead: 'Селектор возвращает число.', minutes: 2, code: 'const selectCount = (s: RootState) => s.cart.length;',
        question: 'Нужен ли тут createSelector?',
        choices: ['Нет: число сравнивается по значению', 'Да, всегда', 'Да, иначе ошибка', 'Нет: length нельзя в селекторе'], correct: 0,
        explain: '3 === 3 даёт true: лишней перерисовки не будет. createSelector нужен для массивов и объектов.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: корзина вдруг опустела. Как найти, какое действие её очистило?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'DevTools', title: 'Кто <em>очистил</em> корзину?', lead: 'Корзина вдруг пустая.', minutes: 2,
        question: 'Как найти действие, которое очистило корзину?',
        choices: ['Redux DevTools: список действий и что изменилось', 'console.log в каждом компоненте', 'Перезагрузить страницу', 'Перечитать весь код'],
        correct: 0, explain: 'В Redux каждое изменение это действие. DevTools показывает их списком и что поменялось после каждого.',
        notes: 'Голосование до объяснения.' },
      { self: 'configureStore включает Redux DevTools сам. В браузере вкладка Redux: слева список действий, справа действие с payload, всё состояние после него и Diff, что именно изменилось.\n\nПолзунок внизу возвращает приложение к любому шагу: «путешествие во времени».',
        id: 'devtools', focus: [[3, 4], [5, 8], [9, 9]], type: 'theory', tag: 'тема 4 из 4', section: 'DevTools', title: 'Redux <em>DevTools</em>',
        lead: 'Каждое действие на виду.', minutes: 2, file: 'DevTools',
        code: '// configureStore включает DevTools сам\n\n// вкладка Redux в DevTools браузера:\n//   слева список действий: cart/add, user/loggedIn\n//   справа:\n//     Action: { type, payload }\n//     State: всё состояние после действия\n//     Diff: что именно изменилось\n//   ползунок внизу: путешествие во времени',
        items: [['Список действий', 'Какие действия и в каком порядке.', 'action log — журнал действий'], ['Diff', 'Что изменилось после действия.', 'state diff — разница'], ['Ползунок', 'Вернуться к любому шагу и посмотреть экран.', 'time travel — путешествие во времени']],
        notes: 'Покажите вживую: добавьте два товара, очистите корзину, найдите cart/clear в списке.' },
      { self: 'Проверьте себя: где в Redux DevTools видно, что именно поменялось после действия?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'DevTools', title: 'Что <em>поменялось</em>?', lead: 'Вкладка Redux в DevTools.', minutes: 2,
        question: 'Где видно, что именно поменялось после действия?', choices: ['Diff', 'Action', 'Network', 'Console'], correct: 0,
        explain: 'Diff показывает только изменения. Action показывает само действие, State всё состояние целиком.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Смотрим действия в DevTools.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «ушло ли действие? что вернул селектор?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>кофейня на Redux</em>',
        lead: 'Компоненты читают стор и шлют действия.', minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи на Redux. Форма, список, фильтр, счётчик и сохранение.\n\nПосле каждого шага смотрите действия в Redux DevTools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи на Redux</em>',
        lead: 'Форма, список, фильтр, счётчик, сохранение.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет Provider', problem: 'Хотели прочитать стор, а получили «could not find react-redux context value».', ask: 'Чего не хватает выше по дереву?', bad: 'createRoot(root).render(<App />);\n// could not find react-redux context value', good: '<Provider store={store}>\n  <App />\n</Provider>', why: 'useSelector ищет стор в Provider выше по дереву.' },
      { title: 'Лишние перерисовки', problem: 'Компонент перерисовывается от любого действия, и React-Redux предупреждает.', ask: 'Что возвращает селектор каждый раз?', bad: 'const lines = useAppSelector((s) =>\n  s.cart.map((l) => ({ ...l })));\n// warning: different result', good: 'const lines = useAppSelector(selectLines);\n// selectLines = createSelector(…)', why: 'Новый массив каждый раз — React-Redux думает, что данные изменились.' },
      { title: 'Весь стор', problem: 'Хотели только число товаров, а компонент перерисовывается от любого действия.', ask: 'На что подписан компонент?', bad: 'const state = useAppSelector((s) => s);\nreturn <span>{state.cart.length}</span>;', good: 'const count = useAppSelector(selectCount);', why: 'Подписка на всё — перерисовка от любого действия.' },
      { title: 'dispatch в рендере', problem: 'Открыли корзину — и запросы с перерисовками пошли без конца.', ask: 'Где вызывается dispatch?', bad: 'function Cart() {\n  dispatch(cleared());\n  return …;\n}', good: '<button onClick={() => dispatch(cleared())}>\n  Очистить\n</button>', why: 'Рендер → действие → новый стор → рендер → … бесконечно.' },
      { title: 'Immer: и то, и то', problem: 'Хотели уменьшать количество и удалять товар на нуле, а Redux ругается.', ask: 'Что нельзя делать одновременно в Immer?', bad: 'decreased(state, a) {\n  line.qty -= 1;\n  if (line.qty === 0) return state.filter(…);\n}', good: 'if (line.qty === 1) return state.filter(…);\nline.qty -= 1;', why: 'Нельзя одновременно менять черновик и возвращать новое значение.' },
      { title: 'Типы в каждом файле', problem: 'Типы стора повторяются в каждом файле.', ask: 'Где описать типизированные хуки один раз?', bad: 'const count = useSelector((s: RootState) => …);\nconst dispatch = useDispatch<AppDispatch>();', good: 'const count = useAppSelector(selectCount);\nconst dispatch = useAppDispatch();', why: 'withTypes один раз в hooks.ts — дальше без повторов.' },
    ],

    practice: {
      joint: {
        title: 'Кофейня на Redux', files: 'src/App.tsx',
        tasks: [
          ['Хуки', 'withTypes', 'НОВОЕ'],
          ['Меню', 'useAppDispatch', 'НОВОЕ'],
          ['Значок', 'useAppSelector', 'НОВОЕ'],
          ['Корзина', 'items · total', 'селекторы'],
          ['Промокод', 'useState + dispatch', 'локально / стор'],
          ['«−»', 'новый редьюсер', 'срез'],
          ['Память', 'createSelector', 'НОВОЕ'],
          ['Очистить', 'cleared', 'редьюсер'],
        ],
      },
      solo: {
        title: 'Задачи на Redux', files: 'src/App.tsx',
        tasks: [
          ['Хуки', 'hooks.ts', 'повтор'],
          ['Форма', 'useState → added', 'dispatch'],
          ['Список', 'createSelector', 'чтение'],
          ['Удалить', 'removed', 'dispatch'],
          ['Фильтр', 'changed', 'второй срез'],
          ['Осталось', 'selectLeft', 'селектор'],
          ['Очистить', 'clearedDone', 'редьюсер'],
          ['F5', 'preloadedState', 'localStorage'],
        ],
      },
    },

    glossary: [
      ['Поставщик стора', 'Provider', '«провайдер»', '<Provider store>'],
      ['Хук-селектор', 'useSelector', '«юз селектор»', 'useAppSelector(fn)'],
      ['Хук отправки', 'useDispatch', '«юз диспатч»', 'useAppDispatch()'],
      ['Типизированные хуки', 'typed hooks', '«типизированные»', '.withTypes<T>()'],
      ['Мемоизированный селектор', 'memoized selector', '«мемо-селектор»', 'createSelector'],
      ['Входные селекторы', 'input selectors', '«инпут селекторы»', '[selectA, selectB]'],
      ['Начальное состояние', 'preloaded state', '«прелоадед»', 'preloadedState'],
      ['Локальное состояние', 'local state', '«локальный»', 'useState'],
      ['Глобальное состояние', 'global state', '«глобальный»', 'Redux store'],
      ['Подписка', 'subscription', '«подписка»', 'useSelector'],
      ['Ссылочное равенство', 'reference equality', '«===»', 'prev === next'],
      ['Инструменты Redux', 'Redux DevTools', '«девтулз»', 'расширение'],
      ['Путешествие во времени', 'time travel', '«тайм тревел»', 'ползунок DevTools'],
      ['Тонкие обновления', 'fine-grained updates', '«точечно»', 'только свои данные'],
    ],

    summary: [
      ['Подключить', 'setup', ['`<Provider store={store}>` в main.tsx.', 'hooks.ts: `useSelector.withTypes<RootState>()`.', '`useDispatch.withTypes<AppDispatch>()`.']],
      ['Читать', 'select', ['`const x = useAppSelector(selectX)`.', 'Подписка на свой кусок.', 'Перерисовка, только если x изменился.']],
      ['Менять', 'dispatch', ['`const dispatch = useAppDispatch()`.', '`dispatch(add(item))` в обработчике.', 'Не в рендере!']],
      ['createSelector', 'memo', ['Для map, filter, объектов.', '`createSelector([inputs], fn)`.', 'Вход тот же → результат тот же.']],
      ['Где хранить', 'state', ['Общее — в стор.', 'Поля формы — useState.', 'Вычисления — в селекторах.']],
      ['F5', 'persist', ['`preloadedState` из localStorage.', '`store.subscribe` — сохранять.', 'Тип для JSON.parse — явно.']],
    ],
    exceptions: [
      'Без Provider — ошибка «could not find react-redux context».',
      'Селектор с map/filter без createSelector — лишние перерисовки и warning.',
      'useSelector((s) => s) — подписка на всё.',
      'dispatch в теле компонента — бесконечный цикл.',
      'Immer: не менять черновик и не возвращать новое одновременно.',
      'Компонент только с dispatch не перерисовывается от стора.',
      'Поля формы — в useState, не в стор.',
      'JSON.parse возвращает any — дайте preloadedState явный тип.',
      'Хуки — из hooks.ts, а не голые useSelector/useDispatch.',
      'Логгер-middleware печатает все действия — удобно для отладки.',
    ],
  };
})();
