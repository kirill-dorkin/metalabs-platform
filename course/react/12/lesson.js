/* React #12. Redux в компонентах */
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
    track: 'react', n: 12, title: 'Redux в компонентах',
    methods: ['useAppSelector', 'useAppDispatch', 'useSelector', 'useDispatch', 'createSelector', 'dispatch', 'withTypes', 'useState'],
    materials: {
      joint: { title: 'Вместе: кофейня на Redux', files: ['src/App.tsx', 'src/cartSlice.ts', 'src/store.ts', 'src/main.tsx'] },
      solo: { title: 'Самостоятельно: задачи на Redux', files: ['src/App.tsx', 'src/todosSlice.ts', 'src/store.ts', 'src/main.tsx'] },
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
      h1: 'Redux<br><span>в React</span>',
      sub: 'Provider даёт стор всем, useSelector читает нужный кусок, useDispatch отправляет действия. Компонент обновляется, только когда изменились его данные.',
      pills: ['Provider', 'useSelector', 'useDispatch', 'withTypes', 'createSelector', 'DevTools'],
      console: [['selectCount(s)', '3', 'number'], ['dispatch(add(x))', '→ cart/add', 'string'], ['prev === next', 'true', 'boolean'], ['createSelector', 'тот же []', 'element']],
      input: 'useAppSelector(selectCount)',
      caption: 'react-redux',
    },
    end: {
      h1: 'Читаем селектором,<br><em>меняем действием.</em>',
      p: 'Provider в main.tsx, типизированные хуки в hooks.ts. useAppSelector подписывает компонент на кусок стора, useAppDispatch отправляет действия. Формы и временное — в useState, общее — в сторе. Массивы из селекторов — через createSelector.',
      tags: ['<Provider store>', '.withTypes<RootState>()', 'useAppSelector(selectX)', 'dispatch(add(x))', 'createSelector'],
      next: 'асинхронность в Redux — загрузка данных через createAsyncThunk.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['useSelector без Provider', '✗ ошибка: нет стора', 'error'], ['селектор вернул то же число', 'без перерисовки', 'boolean'], ['useSelector(s => s.cart.items.map(…))', 'перерисовка всегда + warning', 'error'], ['компонент только с dispatch', 'не перерисуется от стора', 'boolean'],
          ['dispatch(add) в рендере', '✗ бесконечный цикл', 'error'], ['текст поля в сторе', 'можно, но лишнее — useState', 'string'], ['useSelector(s => s)', '✗ перерисовка на всё', 'error'], ['useAppSelector', 'знает RootState', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #12. В прошлый раз стор жил в терминале. Сегодня — в React. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стор</em>', lead: 'React #11.', minutes: 2,
        code: 'store.subscribe(() => console.log("!"));\nstore.dispatch(add(latte));\nstore.dispatch({ type: "cart/oops" });', question: 'Сколько раз выведется «!»?', choices: ['0', '1', '2', '3'], correct: 2,
        explain: 'Подписчик вызывается после КАЖДОГО dispatch, даже если состояние не изменилось. useSelector поэтому сравнивает значения — и перерисовывает только при изменении.', notes: 'Сегодня роль подписчика берёт useSelector.' },
      { type: 'theory', tag: 'подключить', section: 'Подключение', title: 'Provider и <em>хуки</em>', lead: 'Три строчки — и стор доступен любому компоненту.', minutes: 5,
        code: '// main.tsx — один раз\n<Provider store={store}>\n  <App />\n</Provider>\n\n// hooks.ts — типизированные хуки, один раз\nexport const useAppSelector = useSelector.withTypes<RootState>();\nexport const useAppDispatch = useDispatch.withTypes<AppDispatch>();\n\n// любой компонент\nconst count = useAppSelector(selectCount);\nconst dispatch = useAppDispatch();\n<button onClick={() => dispatch(add(latte))}>+</button>',
        items: [['Provider', 'Как провайдер контекста (React #9), но для стора.', 'react-redux'], ['useAppSelector', 'Читает кусок стора и подписывается на него.', 'selector hook'], ['useAppDispatch', 'Отдаёт dispatch — отправлять действия.', 'dispatch hook']],
        notes: 'withTypes — чтобы не писать (s: RootState) в каждом компоненте.' },
      { type: 'selector', tag: 'перерисовки', section: 'Как обновляется', title: 'Кто <em>перерисуется</em>?', lead: 'Нажимайте «Следующий шаг»: селекторы сравнивают старое и новое.', minutes: 6, steps: U.length, notes: 'Сравните с React #10: тот же принцип — сравнение ===. createSelector — как useMemo для стора.' },
      { type: 'theory', tag: 'где хранить', section: 'Архитектура', title: 'Стор или <em>useState</em>?', lead: 'Не всё состояние — глобальное.', minutes: 4,
        code: 'function LoginForm() {\n  // ✓ локально: текст в поле нужен только форме\n  const [text, setText] = useState("");\n  const dispatch = useAppDispatch();\n\n  function submit(e: React.FormEvent) {\n    e.preventDefault();\n    // ✓ в стор: имя нужно шапке, корзине, заказу\n    dispatch(loggedIn(text));\n    setText("");\n  }\n  …\n}',
        items: [['В стор', 'Нужно многим компонентам или переживает страницы.', 'global state'], ['В useState', 'Поля формы, открыто/закрыто, наведение.', 'local state'], ['Вычисления', 'В селекторах, не в состоянии.', 'derived']],
        notes: 'Вопрос группе: «фильтр каталога — куда?» (зависит: если должен сохраняться при переходах — в стор или в адрес, React #7).' },
      { type: 'theory', tag: 'createSelector', section: 'Архитектура', title: 'Селектор с <em>памятью</em>', lead: 'Если селектор создаёт массив или объект — запоминайте.', minutes: 4,
        code: '// ✗ новый массив на каждый вызов\nconst selectLines = (s: RootState) =>\n  s.cart.map((l) => ({ ...l, title: … }));\n\n// ✓ тот же массив, пока cart и products те же\nexport const selectLines = createSelector(\n  [(s: RootState) => s.cart, (s: RootState) => s.products],\n  (cart, products) => cart.map((l) => ({ ...l, title: … }))\n);\n\n// число или строка — можно и без createSelector\nexport const selectCount = (s: RootState) => s.cart.length;',
        items: [['Входы', 'Массив простых селекторов — что используем.', 'input selectors'], ['Результат', 'Считается, только если входы изменились.', 'memoization'], ['Когда', 'map, filter, объекты — да. Числа — не обязательно.', 'reference']],
        notes: 'В консоли dev-режима React-Redux сам предупредит о «different result». Покажите это вживую.' },
      { type: 'theory', tag: 'DevTools', section: 'Отладка', title: 'Redux <em>DevTools</em>', lead: 'Расширение браузера: каждое действие и состояние — как на ладони.', minutes: 3,
        code: '// configureStore включает DevTools сам — ничего писать не нужно\n\n// вкладка Redux в DevTools браузера:\n//   слева — список действий: cart/add, cart/add, user/loggedIn\n//   справа:\n//     Action — { type, payload }\n//     State  — всё состояние после действия\n//     Diff   — что именно изменилось\n//   ползунок внизу — «путешествие во времени»',
        items: [['Action', 'Какое действие и с каким payload.', 'action log'], ['Diff', 'Что изменилось после действия.', 'state diff'], ['Time travel', 'Вернуться к любому шагу и посмотреть экран.', 'time travel']],
        notes: 'Поставьте расширение Redux DevTools — пригодится на хакатоне.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: map в селекторе, useSelector(s => s), dispatch в рендере.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки в связке React и Redux.', minutes: 4, notes: 'Учите читать сообщения React-Redux — они очень понятные.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>кофейня на Redux</em>', lead: 'Хуки, меню, значок, корзина, промокод, новые редьюсеры.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>задачи на Redux</em>', lead: 'Форма, список, фильтр, счётчик, сохранение.', minutes: 15, notes: 'Спрашивайте: «это в стор или в useState?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: корзина на Redux.' },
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
