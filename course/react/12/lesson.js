/* React #12. Redux в компонентах
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0). 23.12 разобран заново для новичков: пять тем с кодом
   по шагам урока (подключить стор, прочитать, отправить действие, стор или useState, createSelector), у каждой вопрос до
   и действие после; «без кода» про кассу, бланк официанта и его телефон. Вид «кто перерисуется» показывает две вещи:
   чтение стора (тема 2) и селектор с памятью (тема 5). Всё, что сказано о перерисовках и предупреждениях, проверено запуском
   react-redux 9 и Redux Toolkit 2 в jsdom. Задания практики прежние.
   01.01.2027 проект урока «Кот недели» вместо набора кода, домашнее по ступени 3 (docs/PRACTICE.md). */
(() => {
  // Вид «кто перерисуется»: код слева, справа действие, стор и карточки компонентов. c: [было, стало, решение r/s/n] по карточкам
  const READ_CODE = 'function Header() {\n  const count = useAppSelector(selectCount);\n  return <span>🛒 {count}</span>;\n}\nfunction CartTotal() {\n  const total = useAppSelector(selectTotal);\n  return <p>Итого: {total} сом</p>;\n}\nfunction PromoNote() {\n  const promo = useAppSelector((s) => s.cart.promo);\n  return <small>{promo ?? "без скидки"}</small>;\n}';
  const MEMO_CODE = 'import { createSelector } from "@reduxjs/toolkit";\n\n// ✗ без памяти: каждый вызов даёт новый массив\nconst selectLinesRaw = (s: RootState) =>\n  s.cart.items.map((i) => i.title + " × " + i.qty);\n\n// ✓ с памятью: тот же массив, пока items те же\nexport const selectLines = createSelector(\n  [selectItems],\n  (items) => items.map((i) => i.title + " × " + i.qty)\n);';
  const VIEW = {
    read: {
      file: 'App.tsx', comp: ['Header', 'CartTotal', 'PromoNote'], code: READ_CODE,
      steps: [
        { line: [2, 6, 10], action: null, state: '{ items: [], promo: null }',
          c: [['—', '0', 'r'], ['—', '0', 'r'], ['—', 'null', 'r']],
          say: 'Первый показ. Каждый `useAppSelector` вызвал свой селектор, запомнил ответ и подписался на стор.', term: 'subscription — подписка' },
        { line: [2, 6], action: 'add(latte)', state: '{ items: [Латте × 1], promo: null }',
          c: [['0', '1', 'r'], ['0', '250', 'r'], ['null', 'null', 's']],
          say: 'Пришло `add(latte)`. Хуки снова вызвали селекторы и сравнили ответ с прошлым через ===. У Header и CartTotal числа новые: их перерисовали.', term: 'reference equality — сравнение через ===' },
        { line: [6, 10], action: 'applyPromo("KOFE10")', state: '{ items: [Латте × 1], promo: "KOFE10" }',
          c: [['1', '1', 's'], ['250', '225', 'r'], ['null', '"KOFE10"', 'r']],
          say: 'Промокод. Товаров по-прежнему 1, поэтому Header пропущен. Сумма и промокод изменились: CartTotal и PromoNote перерисованы.' },
        { line: [], action: '{ type: "cart/oops" }', state: 'не изменился',
          c: [['1', '1', 's'], ['225', '225', 's'], ['"KOFE10"', '"KOFE10"', 's']],
          say: 'Чужое действие из разминки. Стор не изменился, ответы те же: никто не перерисован, хотя подписчик и сработал.', term: 'fine-grained updates — точечные обновления' },
      ],
    },
    memo: {
      file: 'cartSlice.ts', comp: ['selectLinesRaw', 'selectLines'], code: MEMO_CODE,
      steps: [
        { line: [5, 10], action: 'add(latte)', state: 'items: [] → [Латте × 1]',
          c: [['[]', 'новый […]', 'r'], ['[]', 'новый […]', 'r']],
          say: 'Добавили латте: items изменились. Оба селектора построили новый массив, и строка «Латте × 1» появилась в корзине. Здесь перерисовка нужна.' },
        { line: [4, 5], action: 'applyPromo("KOFE10")', state: 'items те же', bad: true,
          c: [['[…]', 'новый […]', 'r'], ['[…]', 'тот же […]', 's']],
          say: 'Промокод не трогал items, а `map` всё равно построил новый массив. === даёт false, и список перерисован зря.', term: 'new reference — новая ссылка' },
        { line: [8, 10], action: 'applyPromo("KOFE10")', state: 'items те же',
          c: [['[…]', 'новый […]', 'r'], ['[…]', 'тот же […]', 's']],
          say: '`createSelector` видит, что вход items тот же. Он не считает заново и отдаёт прошлый массив: === даёт true, перерисовки нет.', term: 'memoization — запоминание' },
      ],
    },
  };
  const DEC = { r: 'перерисован', s: 'пропущен', n: '—' };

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

Магазин из домашнего React #11 получает страницу: шапка с именем и значком, вход и выход, каталог, корзина с итогом, заказ и распродажа. Каждый компонент сам читает стор, через props ничего не передаём. Срезы и стор уже готовы.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. ТЗ в src/App.tsx, компоненты пишите там же, под строкой «ВАШ КОД». Готового кода в шагах нет: вы пишете сами по описанию. Логгер в консоли показывает каждое действие.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов):
• шаг 1: страница и хуки с типами useAppSelector и useAppDispatch;
• шаг 2: шапка, имя и сумма корзины;
• шаги 3 и 4: вход и выход, текст поля в useState, имя в сторе;
• шаг 5: каталог и кнопка «В корзину»;
• шаги 6 и 7: строки корзины через createSelector, доставка и итог;
• шаг 8: оформить заказ и очистить корзину;
• шаг 9: распродажа, новый редьюсер в срезе товаров.
Бонус по желанию: корзина остаётся после F5, кнопка «✕» в строке.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Подключить стор ко всему приложению', 'provider', '`<Provider store>` в main.tsx, хуки с типами один раз в hooks.ts'],
        ['Прочитать данные стора в компоненте', 'select', '`useAppSelector` берёт свою часть и перерисовывает, когда она изменилась'],
        ['Отправить действие по нажатию кнопки', 'dispatch', '`dispatch(add(drink))` пишут в обработчике, а не в теле компонента'],
        ['Разделить данные между стором и useState', 'where', 'В стор то, что нужно многим; поля формы и окна в useState'],
        ['Запомнить расчёт селектора через createSelector', 'memo', 'Тот же массив, пока входы те же: нет лишних перерисовок'],
      ],
    },
    end: {
      next: 'React #13: асинхронность в Redux, загрузка данных через createAsyncThunk.',
    },

    // «Без кода» (шаблон движка scene): одна касса на всех (стор), бланк официанта (действие), телефон только о своём столе (селектор)
    scene: { main: {
      steps: [
        { art: 'board', label: 'Одна касса', screen: true, title: 'КАССА', rows: [['Стол 4', 'Латте × 1'], ['Стол 7', 'Чай × 2'], ['Итого', '490']],
          say: 'В кофейне одна касса на всех. В ней заказы каждого стола. Так и стор: одни данные на всё приложение.' },
        { art: 'form', label: 'Бланк официанта', title: 'ЗАКАЗ', rows: [['Стол', '4'], ['Добавить', 'Латте']], edit: 2,
          say: 'Официант не исправляет кассу руками. Он отправляет бланк «стол 4: добавить латте», и касса сама меняет заказ.' },
        { art: 'notify', label: 'Только свой стол', tables: ['Стол 4', 'Стол 7', 'Стол 9'], on: 0, text: 'Латте × 2',
          say: 'Каждый телефон следит только за своим столом. У стола 4 латте стало два: показал только его телефон, а телефоны столов 7 и 9 молчат.' },
      ],
      sum: 'Компонент отправляет действие в стор и перерисовывается только от своей части.',
      term: 'dispatch — отправить действие, selector — выбрать свою часть',
    } },

    views: {
      // кто перерисовался после действия: s.demo — read (тема 2) или memo (тема 5)
      selector(s, st, h) {
        const V = VIEW[s.demo || 'read'], n = V.steps.length, i = Math.max(0, Math.min(st.step || 0, n - 1)), t = V.steps[i];
        const card = (k) => {
          const [was, now, d] = t.c[k];
          return '<div class="us-card ' + d + '"><b>' + V.comp[k] + '</b><div class="us-vals"><code>' + h.esc(was) + '</code><i>→</i><code>' + h.esc(now) + '</code></div><span>' + DEC[d] + '</span></div>';
        };
        return '<div class="pair us-pair"><div class="pane left"><div class="pane-heading"><span>код</span><span>ШАГ ' + (i + 1) + ' / ' + n + '</span></div>' + h.codeWindow(V.code, { active: t.line, caption: V.file }) + h.stepButtons(i, n) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="us-store' + (t.bad ? ' bad' : '') + '"><div><span class="caps">действие</span><code>' + h.esc(t.action || '—') + '</code></div><div><span class="caps">стор</span><code>' + h.esc(t.state) + '</code></div></div>'
          + '<div class="us-cards" style="grid-template-columns:repeat(' + V.comp.length + ',1fr)">' + V.comp.map((_, k) => card(k)).join('') + '</div>'
          // место под предупреждение занято на всех шагах: при смене шага ничего не сдвигается
          + (s.demo === 'memo' ? '<div class="us-warn"' + (t.bad ? '' : ' style="visibility:hidden"') + '>⚠ Selector selectLinesRaw returned a different result when called with the same parameters</div>' : '') + '</div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: Redux в компонентах. В прошлом уроке стор жил отдельно от экрана. Сегодня компоненты читают из него данные и отправляют в него действия.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. В React #11 стор был без компонентов: dispatch и getState в консоли. Сегодня тот же стор кофейни подключаем к экрану.' },
      { self: 'Разминка по уроку React #11: подписчик стора срабатывает на каждое отправленное действие, даже если состояние не изменилось.\n\nСегодня компоненты тоже подписываются на стор, но перерисовываются не от каждого действия.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стор</em>', lead: 'Урок React #11: подписчики.', minutes: 2,
        code: 'store.subscribe(() => console.log("!"));\nstore.dispatch(add(latte));\nstore.dispatch({ type: "cart/oops" });',
        question: 'Сколько раз выведется «!»?', choices: ['0', '1', '2', '3'], correct: 2,
        explain: 'Подписчик срабатывает на каждое действие, даже на незнакомое cart/oops. Если бы компонент перерисовывался так же, экран обновлялся бы зря.',
        notes: 'Голосование. После ответа: «Сегодня увидим, что компонент тоже подписан, но перерисуется, только если его данные изменились».' },
      { self: 'Разминка по урокам JS #13 и React #10: два массива с одинаковым содержимым это разные объекты, === даёт false.\n\nСегодня это объяснит лишние перерисовки от селекторов.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>===</em>', lead: 'Уроки JS #13 и React #10: сравнение ссылок.',
        minutes: 2, code: 'console.log([1, 2] === [1, 2]);', question: 'Что выведется?', choices: ['false', 'true', 'Ошибка', 'undefined'], correct: 0,
        explain: '=== у массивов сравнивает, тот же ли это объект. Два новых массива разные, даже с одинаковым содержимым.',
        notes: 'Голосование. Запомните ответ группы: вернёмся к нему в теме про createSelector.' },
      { self: 'Как Redux работает с компонентами, на примере кофейни. Касса одна на всех: это стор. Официант отправляет бланк, а касса сама меняет заказ: это действие и dispatch. Телефон официанта показывает только его стол: это селектор.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Redux: <em>шлём действие, читаем своё</em>',
        lead: 'Касса, бланк и телефоны официантов.', minutes: 2,
        notes: 'Без кода. На третьем шаге спросите: «Что, если бы телефон звенел от заказа любого стола?» Официант бегал бы зря. Так и компонент перерисовывался бы зря.' },

      // ── Тема 1: Provider и хуки с типами
      { self: 'Проверьте себя до объяснения. Компонент читает стор хуком useSelector, а в main.tsx приложение не обёрнуто в Provider. Что будет?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Подключение', title: 'Стор <em>без Provider</em>', lead: 'В React #9 провайдер был у контекста.', minutes: 1,
        code: '// main.tsx\ncreateRoot(root).render(<App />);\n\n// Header.tsx, внутри App\nconst count = useSelector(selectCount);',
        question: 'Что случится, когда Header прочитает стор?',
        choices: ['Ошибка: стор не найден', 'count будет 0', 'count будет undefined', 'Всё работает: стор же импортирован'], correct: 0,
        explain: 'Хук ищет стор выше по дереву компонентов. Без Provider его там нет, и React-Redux пишет ошибку «could not find react-redux context value».',
        notes: 'Голосование до объяснения. Многие выберут «работает, стор же импортирован»: импорт в store.ts не кладёт стор в дерево компонентов.' },
      { self: 'Стор подключают один раз на всё приложение. В main.tsx приложение оборачивают в Provider из библиотеки react-redux: теперь любой компонент внутри видит стор. Это тот же приём, что провайдер контекста в React #9.\n\nВ hooks.ts один раз пишут хуки с типами. Сами useSelector и useDispatch берут из react-redux, типы RootState и AppDispatch из store.ts. Дальше компоненты берут их оттуда, и редактор подсказывает поля стора.',
        id: 'provider', focus: [[2, 3], [5, 7], [10, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Подключение', title: 'Provider <em>и хуки</em>',
        lead: 'Подключаем стор один раз.', minutes: 3, file: 'main.tsx и hooks.ts',
        code: '// main.tsx: один раз на всё приложение\nimport { Provider } from "react-redux";\nimport { store } from "./store";\ncreateRoot(document.getElementById("root")!).render(\n  <Provider store={store}>\n    <App />\n  </Provider>\n);\n// hooks.ts: RootState и AppDispatch из store.ts\nimport { useDispatch, useSelector } from "react-redux";\nexport const useAppSelector =\n  useSelector.withTypes<RootState>();\nexport const useAppDispatch =\n  useDispatch.withTypes<AppDispatch>();',
        items: [['react-redux', 'Связка React и Redux.', 'react-redux — мост React и Redux'], ['<Provider store>', 'Стор виден любому компоненту внутри.', 'Provider — поставщик стора'], ['withTypes', 'Хуки знают типы стора.', 'typed hooks — хуки с типами']],
        notes: 'Шаг 1: откуда что берём (store.ts из прошлого урока). Шаг 2: сравните с ThemeContext.Provider из React #9. Шаг 3: RootState и AppDispatch вы описали в React #11, withTypes один раз связывает их с хуками.' },
      { self: 'Попробуйте сами: подключите стор к приложению и напишите хуки с типами. Скажите, что вписать вместо каждого ___, потом откройте решение.', type: 'try', tag: 'пропуски', section: 'Подключение',
        title: 'Подключите <em>стор</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// main.tsx: стор для всего App\n// hooks.ts: хук чтения знает RootState,\n//           хук отправки знает AppDispatch']],
        file: 'main.tsx', task: 'Что вписать вместо каждого ___?',
        how: '<___ store={store}>\n  <App />\n</___>\n\nexport const useAppSelector =\n  useSelector.___<RootState>();\nexport const useAppDispatch =\n  useDispatch.withTypes<___>();',
        answer: '<Provider store={store}>\n  <App />\n</Provider>\n\nexport const useAppSelector =\n  useSelector.withTypes<RootState>();\nexport const useAppDispatch =\n  useDispatch.withTypes<AppDispatch>();',
        lines: [['<Provider store={store}>', 'обёртка вокруг App: стор виден всем внутри.'], ['</Provider>', 'закрывающий тег с тем же именем.'], ['withTypes<RootState>()', 'хук чтения знает, что лежит в сторе.'], ['withTypes<AppDispatch>()', 'хук отправки знает действия стора.']],
        notes: 'Частая ошибка: <Provider> без store={store}. Тогда TypeScript подчеркнёт: у Provider нет обязательного свойства store.' },

      // ── Тема 2: чтение стора
      { self: 'Проверьте себя до объяснения. Header показывает число товаров. В корзине один латте, и пришло действие «применить промокод». Число товаров не изменилось. Перерисуется ли Header?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Чтение', title: 'Перерисуется <em>ли значок</em>?', lead: 'Компонент читает число товаров.', minutes: 1,
        code: 'function Header() {\n  const count = useAppSelector(selectCount);\n  return <span>🛒 {count}</span>;\n}\n// в корзине 1 латте\nstore.dispatch(applyPromo("KOFE10"));',
        question: 'Число товаров осталось 1. Перерисуется ли Header?',
        choices: ['Нет: count остался 1', 'Да: стор изменился', 'Да: перерисуются все компоненты', 'Нет: Header вообще не обновляется'], correct: 0,
        explain: 'После действия хук снова вызывает selectCount и сравнивает ответ с прошлым: 1 === 1. Ответ тот же, Header не перерисуется.',
        notes: 'Голосование до объяснения. Тем, кто ответил «да, стор изменился», напомните кассу: телефон молчит, если поменялся чужой стол.' },
      { self: 'Компонент читает стор хуком useAppSelector. В скобках селектор: функция, которая получает всё состояние и возвращает нужную часть. Селекторы selectCount и selectTotal вы написали в React #11.\n\nХук подписывает компонент на стор. После каждого изменения стора он снова вызывает селектор и сравнивает ответ с прошлым через ===. Ответ другой: компонент перерисуется. Тот же: нет.\n\nКороткий селектор можно написать прямо в хуке: (s) => s.cart.promo.',
        id: 'select', focus: [[5, 5], [9, 13], [11, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Чтение', title: 'Читаем <em>стор</em>',
        lead: 'Каждый компонент берёт свою часть.', minutes: 3, file: 'App.tsx',
        code: 'import { useAppSelector } from "./hooks";\nimport { selectCount, selectTotal } from "./cartSlice";\n\nfunction Header() {\n  const count = useAppSelector(selectCount);\n  return <span className="badge">🛒 {count}</span>;\n}\n\nfunction CartTotal() {\n  const total = useAppSelector(selectTotal);\n  const promo = useAppSelector((s) => s.cart.promo);\n  return <p>Итого: {total} сом {promo && "по промокоду"}</p>;\n}',
        items: [['useAppSelector', 'Вызывает селектор, отдаёт ответ.', 'selector — выбор части стора'], ['Подписка', 'Ответ изменился: перерисовка. Тот же: нет.', 'subscription — подписка'], ['(s) => s.cart.promo', 'Короткий селектор прямо в хуке.', 'inline selector — селектор на месте']],
        notes: 'Шаг 1: селектор из React #11, только теперь его вызывает хук. Шаг 2: у CartTotal два хука, каждый подписан отдельно. Шаг 3: в хук можно передать стрелку, если селектор нужен одному компоненту.' },
      { optional: true, self: 'Пройдите по шагам: в стор приходят действия, и каждый useAppSelector сравнивает новый ответ селектора со старым. Перерисуется только тот компонент, у которого ответ изменился.\n\nНа последнем шаге действие из разминки: подписчик сработал, а экран не тронут.',
        id: 'rerender', demo: 'read', type: 'selector', tag: 'перерисовки', section: 'Чтение', title: 'Кто <em>перерисуется</em>?', lead: 'Нажимайте «Следующий шаг»: селекторы сравнивают старое и новое.',
        minutes: 3, steps: VIEW.read.steps.length,
        notes: 'Перед каждым шагом спрашивайте: «Кто перерисуется?», потом листайте. Сравните с memo из React #10: там сравнивались props, здесь ответы селекторов.' },
      { self: 'Проверьте себя: компонент выбрал из стора всё состояние целиком. Вошёл пользователь, корзина не менялась. Перерисуется ли значок?', type: 'quiz', vote: true, tag: 'проверка', section: 'Чтение',
        title: 'Весь стор <em>в одном хуке</em>', lead: 'Селектор возвращает всё состояние.', minutes: 2,
        code: 'function Badge() {\n  const state = useAppSelector((s) => s);\n  return <span>🛒 {state.cart.items.length}</span>;\n}\nstore.dispatch(loggedIn("Айпери"));',
        question: 'Изменился только user. Перерисуется ли Badge?',
        choices: ['Да: селектор вернул новый объект стора', 'Нет: items не менялись', 'Нет: Badge не читает user', 'Ошибка: так писать нельзя'], correct: 0,
        explain: 'Изменился user, и Redux собрал новый объект всего состояния. (s) => s вернул его, === даёт false, Badge перерисован. React-Redux ещё и предупредит об этом в консоли. Пишите useAppSelector(selectCount).',
        notes: 'Голосование. Связь с кассой: телефон, который звенит от любого стола.' },

      // ── Тема 3: отправка действия
      { self: 'Проверьте себя до объяснения. add(latte) из среза корзины вызвали, но не отправили. Сколько товаров будет в корзине?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Отправка', title: 'Действие <em>без отправки</em>', lead: 'add из среза корзины, React #11.', minutes: 1,
        code: '// корзина пустая\nconst action = add(latte);\nconsole.log(action);\nconsole.log(store.getState().cart.items.length);',
        question: 'Что выведет последняя строка?', choices: ['0', '1', 'undefined', 'Ошибка'], correct: 0,
        explain: 'add(latte) только создаёт объект действия { type: "cart/add", payload: latte }. Его видно в первом console.log. Корзина меняется, когда действие отправили через dispatch.',
        notes: 'Голосование до объяснения. Связь с кассой: заполненный бланк, который официант оставил у себя в кармане.' },
      { self: 'Чтобы изменить стор из компонента, нужен dispatch. Его отдаёт хук useAppDispatch.\n\nadd(drink) создаёт действие, dispatch отправляет его в стор. Отправляют в обработчике события: onClick={() => dispatch(add(drink))}. Стрелка нужна, чтобы действие ушло по нажатию, а не при каждой отрисовке.\n\nMenu ничего не читает из стора, поэтому от изменений стора не перерисовывается.',
        id: 'dispatch', focus: [[3, 3], [9, 9], [6, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Отправка', title: 'Отправляем <em>действие</em>',
        lead: 'Кнопка «+» у каждого напитка.', minutes: 3, file: 'Menu.tsx',
        code: '// add из cartSlice.ts, useAppDispatch из hooks.ts\nfunction Menu() {\n  const dispatch = useAppDispatch();\n  return (\n    <ul>\n      {menu.map((drink) => (\n        <li key={drink.id}>\n          {drink.title}: {drink.price} сом\n          <button onClick={() => dispatch(add(drink))}>+</button>\n        </li>\n      ))}\n    </ul>\n  );\n}',
        items: [['useAppDispatch()', 'Отдаёт dispatch стора из Provider.', 'dispatch — отправить действие'], ['dispatch(add(drink))', 'add создаёт действие, dispatch отправляет.', 'action creator — создатель действия'], ['menu.map', 'Своя кнопка и свой drink у каждого напитка.', 'event handler — обработчик события']],
        notes: 'Шаг 2: нажмите «+» в практике и покажите в консоли строку логгера «→ cart/add». Спросите: «А если написать onClick={dispatch(add(drink))}, без стрелки?» Действие уйдёт при отрисовке.' },
      { self: 'Попробуйте сами: значок корзины показывает сумму и по нажатию очищает корзину.', type: 'try', tag: 'пропуски', section: 'Отправка',
        title: 'Значок <em>с кнопкой</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// значок корзины:\n//   сумма из селектора selectTotal\n//   кнопка шлёт действие cleared()\n//   хуки с типами из hooks.ts']],
        file: 'CartBadge.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const total = ___(selectTotal);\nconst dispatch = ___();\n\n<button onClick={() => dispatch(___)}>\n  {total} сом ✕\n</button>',
        answer: 'const total = useAppSelector(selectTotal);\nconst dispatch = useAppDispatch();\n\n<button onClick={() => dispatch(cleared())}>\n  {total} сом ✕\n</button>',
        lines: [['useAppSelector(selectTotal)', 'читает сумму и подписывается на неё.'], ['useAppDispatch()', 'функция отправки действий.'], ['dispatch(cleared())', 'cleared() создаёт действие, dispatch отправляет.']],
        notes: 'Редьюсер cleared ученики допишут в срез на шаге 8 практики. Доп. вопрос: «а dispatch(cleared)?» Уйдёт сама функция, а не действие: TypeScript подчеркнёт.' },
      { optional: true, self: 'Каждое отправленное действие видно в Redux DevTools. Это расширение браузера, configureStore подключает его сам.\n\nВо вкладке Redux слева список действий. Справа: само действие с payload, всё состояние после него и Diff, что именно изменилось. Ползунок внизу возвращает приложение к любому шагу.',
        id: 'devtools', focus: [[3, 3], [4, 7], [8, 8]], type: 'theory', tag: 'дополнительно', section: 'Отправка', title: 'Redux <em>DevTools</em>',
        lead: 'Каждое действие на виду.', minutes: 2, file: 'DevTools',
        code: '// configureStore подключает DevTools сам\n// вкладка Redux в DevTools браузера:\n//   слева список действий: cart/add, user/loggedIn\n//   справа:\n//     Action: { type, payload }\n//     State: всё состояние после действия\n//     Diff: что именно изменилось\n//   ползунок внизу: вернуться к любому шагу',
        items: [['Список действий', 'Какие действия и в каком порядке.', 'action log — журнал действий'], ['Diff', 'Что изменилось после действия.', 'state diff — разница'], ['Ползунок', 'Вернуться к любому шагу.', 'time travel — путешествие во времени']],
        notes: 'Покажите вживую, если расширение стоит: добавьте два напитка, очистите корзину, найдите cart/cleared в списке и откройте Diff. Нет расширения: то же видно в консоли по строкам логгера.' },

      // ── Тема 4: стор или useState
      { self: 'Проверьте себя до объяснения: имя вошедшего пользователя нужно шапке, корзине и странице заказа. Где его хранить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Где хранить', title: 'Имя <em>пользователя</em>', lead: 'Нужно шапке, корзине и заказу.', minutes: 1,
        question: 'Где хранить имя вошедшего пользователя?', choices: ['В сторе', 'В useState формы входа', 'В props каждого компонента', 'В переменной модуля'],
        correct: 0, explain: 'Имя нужно многим компонентам на разных страницах: это общее состояние, ему место в сторе.', notes: 'Голосование до объяснения.' },
      { self: 'Стор не для всего. В стор кладут то, что нужно многим компонентам или должно пережить переход между страницами.\n\nТекст в поле, открыто ли окно, наведена ли мышь остаются в useState компонента. Каждая буква в поле меняет только форму, стор и другие компоненты не трогаются.\n\nВ форме входа текст живёт в useState, а в стор по кнопке уходит итог: имя.',
        id: 'where', focus: [[2, 2], [6, 6], [11, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Где хранить', title: 'Стор или <em>useState</em>?',
        lead: 'Общее в стор, своё в компоненте.', minutes: 3, file: 'LoginForm.tsx',
        code: 'function LoginForm() {\n  const [text, setText] = useState(""); // только форме\n  const dispatch = useAppDispatch();\n  function submit(e: React.FormEvent) {\n    e.preventDefault();\n    dispatch(loggedIn(text)); // имя видят все\n  }\n  return (\n    <form onSubmit={submit}>\n      <input value={text} onChange={(e) => setText(e.target.value)} />\n      <button>Войти</button>\n    </form>\n  );\n}',
        items: [['useState', 'Текст нужен только форме.', 'local state — своё состояние'], ['loggedIn(text)', 'Имя нужно всем.', 'global state — общее состояние'], ['onChange', 'Буква меняет форму, не стор.', 'controlled input — управляемое поле']],
        notes: 'Связь с React #6 (формы) и React #9 (контекст): то же правило. Спросите: «Что будет, если каждую букву отправлять в стор?» Действие на каждую букву, весь список в DevTools забит. Расчёты (сумма, число товаров) не хранят ни там, ни там: их считают селекторы.' },
      { self: 'Проверьте себя: открыто ли меню-гамбургер на телефоне. Где это хранить?', type: 'quiz', vote: true, tag: 'проверка', section: 'Где хранить',
        title: 'Открыто <em>ли меню</em>?', lead: 'Меню-гамбургер в шапке.', minutes: 2, question: 'Где хранить, открыто ли меню в шапке?',
        choices: ['useState в шапке', 'В сторе', 'В localStorage', 'В адресе страницы'], correct: 0,
        explain: 'Это нужно одной шапке и не переживает переход между страницами: хватит useState. В сторе это добавит действия, которые никому больше не нужны.', notes: 'Голосование.' },

      // ── Тема 5: createSelector
      { self: 'Проверьте себя до объяснения: селектор каждый раз возвращает новый массив через map. useAppSelector сравнивает ответы через ===. Когда перерисуется компонент?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Память', title: 'Новый массив <em>каждый раз</em>', lead: 'Селектор с map.', minutes: 2,
        code: 'const selectLines = (s: RootState) =>\n  s.cart.items.map((i) => i.title + " × " + i.qty);', question: 'Когда перерисуется компонент с этим селектором?',
        choices: ['При любом изменении стора', 'Только когда изменилась корзина', 'Никогда', 'Только при первом показе'], correct: 0,
        explain: 'map каждый раз строит новый массив. Изменился стор, хук вызвал селектор, === даёт false. Компонент перерисуется, даже если корзина та же.',
        notes: 'Голосование до объяснения. Напомните вторую разминку: [1, 2] === [1, 2] даёт false.' },
      { self: 'createSelector из Redux Toolkit делает селектор с памятью. В квадратных скобках входы: простые селекторы, которые берут данные из стора. Последняя функция считает результат из входов.\n\nПока входы те же, createSelector не считает заново и возвращает прошлый массив. === даёт true, лишней перерисовки нет. Входов может быть несколько: расчёт получает их по порядку.\n\nДля числа и строки createSelector не нужен: они сравниваются по значению. Он нужен селекторам с map, filter и новыми объектами.',
        id: 'memo', focus: [[3, 5], [8, 9], [10, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Память', title: 'Селектор <em>с памятью</em>',
        lead: 'Тот же массив, пока входы те же.', minutes: 3, file: 'cartSlice.ts', code: MEMO_CODE,
        items: [['map', 'Каждый вызов даёт новый массив.', 'new reference — новая ссылка'], ['[selectItems]', 'Входы: что берём из стора.', 'input selectors — входные селекторы'], ['Расчёт', 'Заново, только если вход изменился.', 'memoization — запоминание']],
        notes: 'Связь с React #10: useMemo делает то же внутри компонента. В практике шаг 7: selectTitles, названия напитков в шапке. В домашнем входов два: корзина и товары.' },
      { optional: true, self: 'Пройдите по шагам: один и тот же расчёт без памяти и с createSelector. Смотрите на второй и третий шаг: промокод не трогает items.',
        id: 'memo-steps', demo: 'memo', type: 'selector', tag: 'по шагам', section: 'Память', title: 'Без памяти <em>и с памятью</em>', lead: 'Нажимайте «Следующий шаг».',
        minutes: 2, steps: VIEW.memo.steps.length,
        notes: 'Предупреждение React-Redux в консоли появляется уже при первом показе: он сам вызывает селектор дважды и видит разные массивы.' },
      { self: 'Проверьте себя: нужен ли createSelector селектору, который возвращает число товаров?', type: 'quiz', vote: true, tag: 'проверка', section: 'Память',
        title: 'Число <em>с памятью</em>?', lead: 'Селектор возвращает число.', minutes: 2, code: 'const selectCount = (s: RootState) =>\n  s.cart.items.reduce((sum, i) => sum + i.qty, 0);',
        question: 'Нужен ли тут createSelector?',
        choices: ['Нет: число сравнивается по значению', 'Да, всегда', 'Да, иначе ошибка', 'Нет: reduce нельзя в селекторе'], correct: 0,
        explain: '3 === 3 даёт true: лишней перерисовки не будет. createSelector нужен, когда селектор строит новый массив или объект.', notes: 'Голосование.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки, которые встретятся в практике.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «Ушло ли действие? Что вернул селектор?»' },
      { type: 'type', project: 'Кот недели', tag: 'проект урока', section: 'Практика', title: 'Голосование <em>«Кот недели»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Четвёртый шаг на странице не виден: он готовит селектор лидеров. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде все компоненты, которые читают стор, и те два, что отправляют действия.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>кофейня на Redux</em>',
        lead: 'Компоненты читают стор и шлют действия.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: задачи на Redux. Форма, список, фильтр, счётчик и сохранение.\n\nПосле каждого шага смотрите действия в Redux DevTools. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>задачи на Redux</em>',
        lead: 'Форма, список, фильтр, счётчик, сохранение.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет Provider', problem: 'Хотели прочитать стор, а получили «could not find react-redux context value».', ask: 'Чего не хватает выше по дереву?', bad: 'createRoot(root).render(<App />);\n// could not find react-redux context value', good: '<Provider store={store}>\n  <App />\n</Provider>', why: 'Хук ищет стор в Provider выше по дереву компонентов.' },
      { title: 'Лишние перерисовки', problem: 'Список перерисовывается от любого изменения стора, и React-Redux предупреждает в консоли.', ask: 'Что возвращает селектор каждый раз?', bad: 'const lines = useAppSelector((s) =>\n  s.cart.items.map((i) => ({ ...i })));\n// returned a different result', good: 'const lines = useAppSelector(selectLines);\n// selectLines = createSelector(…)', why: 'map каждый раз строит новый массив, и === считает, что данные изменились.' },
      { title: 'Весь стор', problem: 'Хотели только число товаров, а значок перерисовывается от любого изменения стора.', ask: 'На что подписан компонент?', bad: 'const state = useAppSelector((s) => s);\nreturn <span>{state.cart.items.length}</span>;', good: 'const count = useAppSelector(selectCount);', why: 'Селектор вернул всё состояние: любое изменение даёт новый объект.' },
      { title: 'dispatch в теле', problem: 'Открыли корзину, и в консоли «Maximum update depth exceeded».', ask: 'Где вызывается dispatch?', bad: 'function Cart() {\n  dispatch(cleared());\n  return …;\n}', good: '<button onClick={() => dispatch(cleared())}>\n  Очистить\n</button>', why: 'Отрисовка шлёт действие, действие меняет стор, стор вызывает отрисовку, и так без конца.' },
      { title: 'Immer: и то, и то', problem: 'Хотели уменьшать количество и удалять товар на нуле, а Redux пишет ошибку.', ask: 'Что нельзя делать одновременно в Immer?', bad: 'decreased(state, a) {\n  line.qty -= 1;\n  if (line.qty === 0) return state.filter(…);\n}', good: 'if (line.qty === 1) return state.filter(…);\nline.qty -= 1;', why: 'Нельзя в одном редьюсере и менять черновик, и возвращать новое значение.' },
      { title: 'Типы в каждом файле', problem: 'Типы стора повторяются в каждом компоненте.', ask: 'Где описать хуки с типами один раз?', bad: 'const count = useSelector((s: RootState) => …);\nconst dispatch = useDispatch<AppDispatch>();', good: 'const count = useAppSelector(selectCount);\nconst dispatch = useAppDispatch();', why: 'withTypes один раз в hooks.ts, дальше компоненты берут готовые хуки.' },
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
      ['Создатель действия', 'action creator', '«экшн криэйтор»', 'add(drink)'],
      ['Мемоизированный селектор', 'memoized selector', '«мемо-селектор»', 'createSelector'],
      ['Входные селекторы', 'input selectors', '«инпут селекторы»', '[selectA, selectB]'],
      ['Начальное состояние', 'preloaded state', '«прелоадед»', 'preloadedState'],
      ['Локальное состояние', 'local state', '«локальный»', 'useState'],
      ['Глобальное состояние', 'global state', '«глобальный»', 'Redux store'],
      ['Подписка', 'subscription', '«подписка»', 'useSelector'],
      ['Ссылочное равенство', 'reference equality', '«===»', 'prev === next'],
      ['Инструменты Redux', 'Redux DevTools', '«девтулз»', 'расширение'],
      ['Путешествие во времени', 'time travel', '«тайм тревел»', 'ползунок DevTools'],
      ['Точечные обновления', 'fine-grained updates', '«точечно»', 'только свои данные'],
    ],

    summary: [
      ['Подключить', 'setup', ['`<Provider store={store}>` в main.tsx.', 'hooks.ts: `useSelector.withTypes<RootState>()`.', '`useDispatch.withTypes<AppDispatch>()`.']],
      ['Читать', 'select', ['`const x = useAppSelector(selectX)`.', 'Подписка на свою часть стора.', 'Перерисовка, только если x изменился.']],
      ['Отправить', 'dispatch', ['`const dispatch = useAppDispatch()`.', '`dispatch(add(drink))` в обработчике.', 'Не в теле компонента: цикл без конца.']],
      ['Где хранить', 'state', ['Нужно многим: в стор.', 'Поля формы и окна: useState.', 'Расчёты: в селекторах.']],
      ['createSelector', 'memo', ['Для map, filter, новых объектов.', '`createSelector([входы], расчёт)`.', 'Входы те же: тот же результат.']],
      ['F5 (для ДЗ)', 'persist', ['`preloadedState` из localStorage.', '`store.subscribe` сохраняет корзину.', 'Тип для JSON.parse пишут явно.']],
    ],
    exceptions: [
      'Без Provider ошибка «could not find react-redux context value».',
      'Селектор с map или filter без createSelector: лишние перерисовки и предупреждение в консоли.',
      'useAppSelector((s) => s) подписывает на всё: перерисовка от любого изменения.',
      'dispatch в теле компонента: отрисовка без конца, «Maximum update depth exceeded».',
      'add(x) без dispatch стор не меняет: это только объект действия.',
      'Immer: не менять черновик и не возвращать новое значение одновременно.',
      'Компонент только с dispatch не перерисовывается от стора.',
      'Поля формы в useState, в стор уходит итог.',
      'JSON.parse возвращает any: дайте preloadedState явный тип.',
      'Хуки берут из hooks.ts, а не голые useSelector и useDispatch.',
      'Логгер в консоли печатает каждое действие: «→ cart/add».',
    ],
  };
})();
