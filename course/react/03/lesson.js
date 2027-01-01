/* React #3. Состояние: useState
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рисунок «карта гостя»), у каждой темы вопрос до объяснения и действие после.
   Свои виды «перерисовка» и «счётчик вживую» оставлены внутри тем. Задания практики прежние.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка»): «без кода» только из жизни (новая карта на каждый визит,
   одна карта у кассы, штамп ставит бариста), код тем стал целыми кусками из работы (карточка товара с избранным,
   функции корзины, тип User), каждая тема на 3 минуты, тексты без длинного тире.
   01.01: вместо «Печатаем код» проект урока «Самса-кликер», домашнее задание по ступени 2 (docs/PRACTICE.md).
   01.01: в практике «+3» стал шагом 3, «Размер» и «VIP» для тех, кто успел. */
(() => {
  const CODE = 'function Counter() {\n  const [count, setCount] = useState(0);\n\n  function add() {\n    setCount(count + 1);\n  }\n\n  return (\n    <div>\n      <p>Чашек: {count}</p>\n      <button onClick={add}>+</button>\n    </div>\n  );\n}';
  const R = [
    { line: [1, 2], render: 1, mem: '0', ui: '0', ev: 'Первый показ', say: 'React вызывает функцию Counter. `useState(0)` значит «запомни 0 для этого компонента». В count пришло 0.', term: 'state — состояние' },
    { line: [9, 10, 11, 12, 13], render: 1, mem: '0', ui: '0', ev: 'JSX → страница', say: 'Функция вернула JSX, и React нарисовал «Чашек: 0».' },
    { line: [4, 5], render: 1, mem: '0 → 1', ui: '0', ev: 'клик «+»', click: true, say: 'Клик. `setCount(1)` не меняет count сразу. Он просит React: «запомни 1 и перерисуй».', term: 'setState — запрос на обновление' },
    { line: [1, 2], render: 2, mem: '1', ui: '0', ev: 'Повторный вызов', say: 'React снова вызывает Counter. Теперь `useState` отдаёт 1: значение, которое он запомнил.', term: 're-render — повторная отрисовка' },
    { line: [9, 10, 11, 12, 13], render: 2, mem: '1', ui: '1', ev: 'обновили DOM', say: 'React сравнил новый JSX со старым и поменял на странице только число.', term: 'reconciliation — сравнение' },
  ];

  window.LESSON = {
    track: 'react', n: 3, title: 'Состояние: useState', standard: 2,
    methods: ['useState', 'setCount', 'onClick'],
    materials: {
      joint: { title: 'Практика: счётчик и корзина кофейни', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      solo: { title: 'Дополнительно: панель игрока', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: футболка и корзина', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Футболка и корзина»

Делаем карточку футболки с корзиной на useState: количество от 1 до 10, цвет, корзина, набор одним кликом, доставка с подарком и итог.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. Код пишите в конце src/App.tsx, под строкой «ВАШ КОД». В шагах с новой темой есть «Как» с пропусками ___, остальное пишете сами.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (9 шагов):
• шаги 1 и 2: количество от 1 до 10;
• шаг 3: цвет футболки;
• шаги 4 и 5: корзина, массив объектов;
• шаг 6: набор одним кликом, сеттер с prev;
• шаг 7: убрать из корзины синие футболки;
• шаг 8: город и подарок, объект в состоянии;
• шаг 9: итог, который считается из корзины и упаковки.
Бонус по желанию: промокод и избранное.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить меняющиеся данные компонента в useState', 'state', '`const [count, setCount] = useState(0)`: значение и функция замены'],
        ['Изменить состояние по клику', 'events', 'В `onClick` передают функцию: React вызовет её при клике'],
        ['Посчитать новое значение состояния из предыдущего', 'updater', '`setCount((prev) => prev + 1)` берёт самое свежее значение'],
        ['Изменить массив и объект в состоянии копией', 'copies', 'Новый массив `[...cart, x]` или объект `{ ...user }`: React видит замену'],
        ['Указать тип состояния, который TypeScript не выведет сам', 'types', '`useState<string[]>([])`: по пустому массиву тип не понять'],
      ],
    },
    end: {
      next: 'React #4: списки и ключи. Рисуем массивы через map и фильтруем их.',
    },

    // «Без кода» (шаблон движка scene), три шага из жизни: новая пустая карта на каждый визит (так работает let count из
    // разминки), одна карта хранится у кассы (useState), штамп ставит только бариста и сразу показывает карту (сеттер и перерисовка)
    scene: { main: { steps: [
      { art: 'stamps', label: 'Каждый раз новая', n: 0, title: 'НОВАЯ КАРТА', pile: true, say: 'Представьте кофейню, где на каждый визит дают новую пустую карту. Штампы не копятся: на карте всегда ноль.' },
      { art: 'stamps', label: 'Одна карта', n: 3, title: 'КАРТА АЙГУЛЬ', say: 'В обычной кофейне карта одна и хранится у кассы. Пришли снова: вам отдают ту же карту с тремя штампами.' },
      { art: 'stamps', label: 'Новый штамп', n: 4, title: 'КАРТА АЙГУЛЬ', fresh: true, say: 'Штамп ставит только бариста. Он отмечает чашку и сразу показывает вам карту: штампов уже четыре.' },
    ], sum: 'React хранит состояние между вызовами компонента. Меняет его только сеттер.', term: 'state — состояние' } },

    views: {
      // Перерисовка: что делает React после setState
      rerender(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, R.length - 1)), t = R[i];
        return '<div class="pair rr-pair"><div class="pane left"><div class="pane-heading"><span>Counter.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + R.length + '</span></div>' + h.codeWindow(CODE, { active: [].concat(t.line) }) + h.stepButtons(i, R.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="rr-grid"><div class="rr-box mem"><span class="caps">память React</span><code>count = ' + h.esc(t.mem) + '</code></div><div class="rr-box run"><span class="caps">вызов функции</span><b>Рендер №' + t.render + '</b></div></div>'
          + '<div class="rr-ev">' + h.esc(t.ev) + '</div>'
          + '<div class="rr-page"><span class="caps">страница</span><div class="rr-ui"><p>Чашек: <b class="' + (i === 4 ? 'flash' : '') + '">' + h.esc(t.ui) + '</b></p><button class="' + (t.click ? 'pressed' : '') + '">+</button></div></div></div></div>';
      },
    },

    play: {
      counter: {
        html: '<h2>Кофейня</h2>\n<p id="count">Чашек: 0</p>\n<div class="row"><button id="minus">−</button><button id="plus">+</button><button id="plus3">+3</button></div>\n<p id="cart">Корзина пуста</p>\n<div class="row"><button id="addLatte">+ Латте</button><button id="addRaf">+ Раф</button><button id="pop">Убрать последний</button></div>',
        css: 'h2{margin:0 0 8px}p{font:700 20px Inter;margin:8px 0}.row{display:flex;gap:8px}button{border:0;border-radius:10px;padding:8px 14px;background:#61dafb;color:#0b1a33;font:800 16px Inter;cursor:pointer}',
        code: 'const [count, setCount] = useState(0);\nconst [cart, setCart] = useState<string[]>([]);\n\n// − не ниже нуля\nsetCount(Math.max(0, count - 1));\n\n// +3: функция-обновлятель\nsetCount((prev) => prev + 1);\nsetCount((prev) => prev + 1);\nsetCount((prev) => prev + 1);\n\n// массив — новая копия\nsetCart([...cart, "Латте"]);\nsetCart(cart.slice(0, -1));',
        realCode: 'var count=0,cart=[];var c=document.querySelector("#count"),k=document.querySelector("#cart");function render(){c.textContent="Чашек: "+count;k.textContent=cart.length?"Корзина: "+cart.join(", "):"Корзина пуста"}'
          + 'document.querySelector("#plus").onclick=function(){count=count+1;render();console.log("setCount →",count)};document.querySelector("#minus").onclick=function(){count=Math.max(0,count-1);render();console.log("setCount →",count)};'
          + 'document.querySelector("#plus3").onclick=function(){count+=3;render();console.log("prev → prev + 1 (×3) →",count)};document.querySelector("#addLatte").onclick=function(){cart=cart.concat(["Латте"]);render();console.log("setCart →",cart.length)};document.querySelector("#addRaf").onclick=function(){cart=cart.concat(["Раф"]);render();console.log("setCart →",cart.length)};'
          + 'document.querySelector("#pop").onclick=function(){cart=cart.slice(0,-1);render();console.log("setCart →",cart.length)};render();',
        flash: { 'setCount →': [1, 5], 'prev': [7, 10], 'setCart': [12, 14] }, hint: 'Нажимайте кнопки и смотрите, какая строка сработала', zoom: 1.15,
      },
    },

    slides: [
      { self: 'Тема урока: состояние. Данные компонента, которые меняются: счётчик, корзина, переключатели. Меняем их по клику, от текущего значения, копией, с типами.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. До сих пор страница не менялась: props только читают. Сегодня компонент запоминает и меняет свои данные.' },
      { self: 'Разминка по уроку React #2: props только читают. Ими управляет родитель, компонент их не меняет.\n\nА где хранить то, что меняется? Об этом урок.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>props</em>', lead: 'Урок React #2: можно ли менять props?',
        minutes: 1, code: 'function Card(props: Props) {\n  props.price = props.price * 2;\n  return <p>{props.price} сом</p>;\n}', question: 'Так можно?',
        choices: ['Нет: props только читают, считают в новую переменную', 'Да, это обычная переменная', 'Да, и родитель увидит новую цену', 'Только с let'],
        correct: 0, explain: 'Props задаёт родитель, компонент их только читает. Для данных, которые меняются, есть состояние: о нём сегодня.',
        notes: 'Голосование.' },
      { self: 'Разминка по урокам JS #16 и React #1: счётчик чашек на обычной переменной. Подумайте, что будет после трёх кликов.\n\nОтвет: в консоли числа растут, а на странице 0. Почему так, разберём сегодня.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Почему <em>не работает</em>?', lead: 'Счётчик на обычной переменной.',
        minutes: 2,
        code: 'function Counter() {\n  let count = 0;\n  const add = () => { count++; console.log(count); };\n  return <button onClick={add}>Чашек: {count}</button>;\n}',
        question: 'Что увидим после трёх кликов?', choices: ['Чашек: 3', 'Чашек: 0, а в консоли 1, 2, 3', 'Ошибку', 'Чашек: 1'], correct: 1,
        explain: 'count меняется, но React об этом не знает и страницу не перерисовывает. Нужна память, о которой React знает: состояние.',
        notes: 'Голосование. Не объясняйте сразу: ответ даст тема 1.' },
      { self: 'Компонент это функция, и React вызывает её заново при каждом обновлении. Обычная переменная внутри начинается с нуля, как новая пустая карта на каждый визит.\n\nСостояние похоже на карту у кассы: React хранит её между вызовами и отдаёт ту же. Новый штамп ставит функция-сеттер, и React сразу рисует компонент заново.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'useState: <em>память компонента</em>',
        lead: 'Как карта гостя со штампами.', minutes: 2,
        notes: 'Шаг 1 свяжите с разминкой: let count = 0 это новая карта на каждый вызов, поэтому на странице 0. Шаг 2: карту хранит касса, у нас React. Шаг 3: штамп ставит только бариста, у нас сеттер; после штампа карту сразу показывают, у нас React перерисовывает. Спросите: «а если гость сам дорисует штамп ручкой?» Касса его не засчитает: так React не видит count++.' },
      { self: '`useState(0)` создаёт память компонента с начальным значением 0. Он возвращает пару: значение и функцию, которая его меняет (сеттер). Пару достают деструктуризацией массива, как в JS #20.\n\nuseState это хук: функция React, имя начинается с use. Хуки вызывают в начале компонента, не внутри if и циклов.\n\nСеттер просит React запомнить новое значение и снова вызвать компонент. Страница обновляется сама.',
        id: 'state', focus: [[1, 1], [4, 5], [8, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'useState', title: 'useState: <em>значение и сеттер</em>',
        lead: 'Память, о которой знает React.', minutes: 3, file: 'Counter.tsx',
        code: 'import { useState } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  //     значение  сеттер     начальное\n\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Чашек: {count}\n    </button>\n  );\n}',
        items: [['Хук', 'Берут из react. Вызывают в начале компонента.', 'hook — хук'], ['Пара', 'Значение и функция, которая его меняет.', 'state — состояние'], ['Сеттер', 'React запомнит `count + 1` и вызовет Counter.', 're-render — перерисовка']],
        notes: 'Вернитесь к разминке: let count меняла переменную, но React не знал. setCount сообщает React. Скажите про правило хуков: useState всегда в начале компонента, иначе React путает, какое значение чьё.' },
      { self: 'Попробуйте сами: счётчик лайков. Создайте состояние и увеличьте его по клику.', type: 'try', tag: 'пропуски', section: 'useState',
        title: 'Сделайте <em>счётчик</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// счётчик лайков:\n//   начинается с 0\n//   значение: likes, сеттер: setLikes\n//   клик по кнопке прибавляет 1']],
        file: 'Likes.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'const [likes, ___] = useState(___);\n\n<button onClick={() => ___}>\n  ♥ {likes}\n</button>',
        answer: 'const [likes, setLikes] = useState(0);\n\n<button onClick={() => setLikes(likes + 1)}>\n  ♥ {likes}\n</button>',
        lines: [['setLikes', 'сеттер: второе в паре.'], ['useState(0)', 'начальное значение 0.'], ['setLikes(likes + 1)', 'новое значение: React перерисует кнопку.']],
        notes: 'Ещё вопрос: «а likes++?» Страница не обновится: React не узнает.' },
      { self: 'Пройдите по шагам, что делает React после клика: от вызова setCount до нового числа на странице.\n\nГлавное на третьем шаге: count не меняется сразу. setCount только просит React перерисовать компонент.',
        type: 'rerender', tag: 'перерисовка', section: 'useState', title: 'Что делает React <em>после клика</em>',
        lead: 'По шагам: от setCount до новой страницы.', minutes: 2, steps: R.length,
        notes: 'Главное на шаге 3: count не стал 1 сразу. Он станет 1 только при следующем вызове функции.' },
      { self: 'Проверьте себя до объяснения: в onClick написали вызов сеттера в фигурных скобках. Что будет?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'События', title: 'Вызов в <em>onClick</em>', lead: 'Сеттер прямо в фигурных скобках.', minutes: 2,
        code: '<button onClick={setCount(count + 1)}>\n  +\n</button>', question: 'Что будет?',
        choices: ['Ошибка «Too many re-renders»', 'Счётчик растёт по клику', 'Ничего', 'Счётчик станет 1 и всё'], correct: 0,
        explain: 'setCount вызвался при отрисовке, а он сам вызывает отрисовку: бесконечный круг. React останавливает его ошибкой.',
        notes: 'Голосование до объяснения. Связь с React #2: alert в onClick срабатывал сразу.' },
      { self: 'В JS #16 вы писали `btn.addEventListener("click", add)`. В React то же пишут прямо в JSX: `onClick={add}`.\n\nВ onClick передают функцию без скобок вызова: React вызовет её при клике. Если нужно своё выражение, его оборачивают в стрелку: `() => setIsFav(!isFav)`.\n\n`!isFav` переворачивает boolean: false станет true, true станет false. Так делают кнопки «в избранное», «открыть меню».\n\nИмена событий пишут в camelCase: onClick, onChange, onSubmit.',
        id: 'events', focus: [[8, 8], [9, 9], [9, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'События', title: 'onClick <em>получает функцию</em>',
        lead: 'Карточка товара.', minutes: 3, file: 'ProductCard.tsx',
        code: 'function ProductCard() {\n  const [qty, setQty] = useState(1);\n  const [isFav, setIsFav] = useState(false);\n  const handleAdd = () => setQty(qty + 1);\n\n  return (\n    <div>\n      <button onClick={handleAdd}>+ {qty}</button>\n      <button onClick={() => setIsFav(!isFav)}>\n        {isFav ? "♥" : "♡"}\n      </button>\n    </div>\n  );\n}',
        items: [['onClick={handleAdd}', 'Имя без скобок: React вызовет функцию при клике.', 'event handler — обработчик'], ['Стрелка', 'Выражение внутри выполнится только при клике.', 'arrow function — стрелка'], ['!isFav', 'Переворачивает: `false` станет `true` и обратно.', 'toggle — переключатель']],
        notes: 'Связь с JS #16: addEventListener("click", fn) тоже получал функцию. Вернитесь к вопросу перед темой: setCount(count + 1) в скобках выполнился при отрисовке, а стрелка ждёт клика. Спросите: «что будет на кнопке после двух кликов по сердечку?» (снова ♡).' },
      { self: 'Проверьте себя: какой вариант уменьшит count только при клике?', type: 'quiz', vote: true, tag: 'проверка', section: 'События',
        title: 'Кнопка <em>минус</em>', lead: 'Четыре записи обработчика.', minutes: 2, question: 'Какой вариант уменьшит count при клике?',
        choices: ['onClick={() => setCount(count - 1)}', 'onClick={setCount(count - 1)}', 'onclick={() => setCount(count - 1)}', 'onClick="setCount(count - 1)"'],
        correct: 0, explain: 'Нужна функция в фигурных скобках и имя onClick в camelCase. Второй вариант вызовется сразу, третий и четвёртый React не поймёт.',
        notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в одном обработчике трижды вызвали setCount(count + 1). Было 0. Что будет на странице после клика?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'От текущего', title: 'Три раза <em>+1</em>', lead: 'Было 0, один клик.', minutes: 2,
        code: 'function addThree() {\n  setCount(count + 1);\n  setCount(count + 1);\n  setCount(count + 1);\n}', question: 'Что на странице после клика?',
        choices: ['1', '3', '0', 'Ошибка'], correct: 0,
        explain: 'Внутри одной отрисовки count не меняется: все три вызова видят 0 и просят 1. Как получить 3, следующий слайд.',
        notes: 'Голосование до объяснения.' },
      { self: 'count внутри одной отрисовки это снимок: он не меняется до следующей. Поэтому три вызова `setCount(count + 1)` дают +1.\n\nЕсли новое значение считают из старого, в сеттер передают функцию: `setCount((prev) => prev + 1)`. React передаст в неё самое свежее значение.',
        id: 'updater', focus: [[1, 5], [7, 11], [8, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'От текущего', title: 'Новое значение <em>из предыдущего</em>',
        lead: 'Кнопка «+3 чашки».', minutes: 3, file: 'Counter.tsx',
        code: 'function addThree() {\n  setCount(count + 1);   // count = 0 → 1\n  setCount(count + 1);   // count всё ещё 0 → 1\n  setCount(count + 1);   // итог +1 ✗\n}\n\nfunction addThreeRight() {\n  setCount((prev) => prev + 1);   // 0 → 1\n  setCount((prev) => prev + 1);   // 1 → 2\n  setCount((prev) => prev + 1);   // 2 → 3 ✓\n}',
        items: [['Снимок', '`count` не меняется внутри одной отрисовки.', 'snapshot — снимок'], ['prev =>', 'React передаст сюда самое свежее значение.', 'updater function — обновлятель'], ['Правило', 'Новое из старого считают через `prev`.', 'functional update — обновление функцией']],
        notes: 'Если в конце объяснения останется время, покажите кнопку +3 на слайде «Счётчик и корзина вживую».' },
      { self: 'Попробуйте сами: кнопка «+2» должна прибавлять два, даже если сеттер вызвали дважды подряд.', type: 'try', tag: 'пропуски',
        section: 'От текущего', title: 'Прибавьте <em>от текущего</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// кнопка «+2»:\n//   два вызова сеттера подряд\n//   каждый берёт свежее значение\n//   итог: +2']], file: 'Counter.tsx',
        task: 'Что вписать вместо каждого ___?', how: 'function addTwo() {\n  setCount((___) => ___ + 1);\n  setCount((___) => ___ + 1);\n}',
        answer: 'function addTwo() {\n  setCount((prev) => prev + 1);\n  setCount((prev) => prev + 1);\n}',
        lines: [['(prev) => prev + 1', 'функция получает свежее значение и возвращает новое.']],
        notes: 'Имя prev условное: можно c или n. Важно, что это функция.' },
      { self: 'Проверьте себя до объяснения: товар добавили в массив корзины через push и передали тот же массив в сеттер. Что на странице?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Копии', title: 'push в <em>состояние</em>', lead: 'Корзина в useState, добавили латте.', minutes: 2,
        code: 'const [cart, setCart] = useState<string[]>([]);\n\ncart.push("Латте");\nsetCart(cart);', question: 'Что на странице после клика?',
        choices: ['Старая корзина: React не заметил', 'Корзина с латте', 'Ошибка', 'Пустая страница'], correct: 0,
        explain: 'React сравнивает «тот же массив?». push меняет старый массив, ссылка та же: React решает, что ничего не изменилось.',
        notes: 'Голосование до объяснения. Связь с JS #13: копия и ссылка.' },
      { self: 'React перерисовывает, когда в сеттер пришёл новый массив или объект. Если изменить старый (push, присвоить поле), ссылка та же, и React ничего не заметит.\n\nПоэтому делают копию: `[...cart, item]`, чтобы добавить, `cart.filter(…)`, чтобы удалить, `{ ...user, vip: true }`, чтобы изменить поле. Это три функции, которые есть в любой корзине.\n\n`useState<string[]>` значит «в корзине строки». Почему тип здесь пишут сами, разберём в теме 5.',
        id: 'copies', focus: [[1, 5], [6, 8], [10, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Копии', title: 'Массивы и объекты: <em>только копии</em>',
        lead: 'Три функции корзины.', minutes: 3, file: 'Cart.tsx',
        code: 'const [cart, setCart] = useState<string[]>([]);\nfunction add(item: string) {\n  // cart.push(item); ✗ тот же массив\n  setCart([...cart, item]);   // ✓ новый\n}\nfunction remove(item: string) {\n  setCart(cart.filter((x) => x !== item));\n}\n\nconst [user, setUser] =\n  useState({ name: "Айгуль", vip: false });\nfunction makeVip() {\n  setUser({ ...user, vip: true });\n}',
        items: [['Добавить', '`[...cart, item]`: новый массив. `push` менял бы старый.', 'mutation — мутация'], ['Удалить', '`filter` вернёт новый массив без товара.', 'immutable update — копией'], ['Изменить поле', 'Новый объект: `name` скопировано, `vip` заменён.', 'spread — разворот']],
        notes: 'Связь с JS #13 и JS #20: копия через ... и filter. Спросите: «а user.vip = true; setUser(user)?» Тот же объект, React не заметит.' },
      { optional: true, self: 'Счётчик и корзина работают по-настоящему. Нажимайте кнопки: подсвечивается код, который сработал.\n\nПопробуйте кнопку +3 и добавление в корзину.',
        type: 'play', demo: 'counter', tag: 'попробуйте', section: 'Копии', title: 'Счётчик и корзина <em>вживую</em>',
        lead: 'Нажимайте: подсвечивается сработавший код.', minutes: 2, say: 'Каждое нажатие: сеттер → новое значение → перерисовка.',
        notes: 'Пусть ученик сам нажмёт +3 и добавит пару товаров.' },
      { self: 'Попробуйте сами: добавьте раф в корзину и отметьте гостя как VIP, не меняя старые данные.', type: 'try', tag: 'пропуски', section: 'Копии',
        title: 'Сделайте <em>копию</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// корзина cart: массив строк\n//   добавить "Раф" новой копией\n// гость user: { name, vip }\n//   vip сделать true новой копией']],
        file: 'Cart.tsx', task: 'Что вписать вместо каждого ___?', how: 'setCart([___, "Раф"]);\n\nsetUser({ ___, vip: true });',
        answer: 'setCart([...cart, "Раф"]);\n\nsetUser({ ...user, vip: true });',
        lines: [['[...cart, "Раф"]', 'новый массив: старые товары и раф.'], ['{ ...user, vip: true }', 'новый объект: старые поля, vip заменён.']],
        notes: 'Ещё вопрос: «а user.vip = true; setUser(user)?» React не заметит: тот же объект.' },
      { self: 'Проверьте себя до объяснения: корзина в useState начинается с пустого массива. Какой тип выведет TypeScript?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Типы', title: 'Тип <em>пустого массива</em>', lead: 'useState([]) без подсказки.', minutes: 2,
        code: 'const [cart, setCart] = useState([]);\nsetCart(["Латте"]);', question: 'Что скажет TypeScript на setCart(["Латте"])?',
        choices: ['Ошибка: по пустому массиву тип не понять', 'Всё хорошо: string[]', 'Всё хорошо: any[]', 'Ошибка только в браузере'], correct: 0,
        explain: 'По [] TypeScript не знает, что будет в массиве, и выводит never[]: туда ничего нельзя положить. Тип подсказывают: useState<string[]>([]).',
        notes: 'Голосование до объяснения.' },
      { self: 'TypeScript выводит тип состояния из начального значения: 0 даёт number, false даёт boolean.\n\nПо пустому массиву и null тип не понять: его пишут в угловых скобках, как дженерик из TS #4: `useState<string[]>([])`.\n\nЛитеральные типы из TS #3 ограничивают значения: `useState<"S" | "M" | "L">("M")`.',
        id: 'types', focus: [[3, 4], [6, 7], [8, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Типы', title: 'useState <em>и типы</em>',
        lead: 'Откуда TypeScript берёт тип состояния.', minutes: 3, file: 'App.tsx',
        code: 'type User = { name: string; vip: boolean };\n\nconst [count, setCount] = useState(0);       // number\nconst [isOpen, setIsOpen] = useState(false); // boolean\n\nconst [cart, setCart] = useState<string[]>([]);\nconst [user, setUser] = useState<User | null>(null);\nconst [size, setSize] = useState<"S" | "M" | "L">("M");\n\n<button onClick={() => setSize("XL")}>XL</button> // ✗',
        items: [['Сам', '`0` даёт `number`, `false` даёт `boolean`.', 'inference — вывод типа'], ['[] и null', 'Тип пишут сами: `<string[]>`.', 'generic — дженерик'], ['Литералы', '`"XL"` нет в типе: ошибка до запуска.', 'literal union — литеральные типы']],
        notes: 'Покажите в редакторе: наведите мышь на cart без типа, там never[]. User | null: пользователь ещё не вошёл, поэтому null.' },
      { self: 'Проверьте себя: счётчик начинается с 0. Что скажет TypeScript на setCount("5")?', type: 'quiz', vote: true, tag: 'проверка', section: 'Типы',
        title: 'Строка <em>в счётчик</em>', lead: 'useState(0), а передаём "5".', minutes: 2, code: 'const [count, setCount] = useState(0);\nsetCount("5");',
        question: 'Что скажет TypeScript?',
        choices: ['Ошибка: string нельзя туда, где number', 'Ничего, count станет 5', 'Ничего, count станет "5"', 'Ошибка только при клике'], correct: 0,
        explain: 'Тип count вывелся из 0: number. Строку TypeScript не пропустит, нужно число без кавычек: setCount(5).', notes: 'Голосование.' },
      { optional: true, self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не обновляется</em>?', lead: 'Сначала читаем ошибку, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «React узнал, что данные изменились?»' },
      { type: 'type', project: 'Игра «Самса-кликер»', tag: 'проект урока', section: 'Практика', title: 'Игра <em>«Самса-кликер»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он готовит память игры. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде useState, prev и копию массива.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же. Шаги 7 и 8 для тех, кто успел.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>счётчик и корзина</em>',
        lead: 'Состояние, клики, копии массива.', minutes: 20, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Шаги 7 и 8 для тех, кто успел: главное закончилось на шаге 6. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: панель игрока. Здоровье, щит, инвентарь и уровень в состоянии, кнопки меняют их.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>панель игрока</em>', lead: 'Состояние и кнопки.',
        minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Обычная переменная', problem: 'Кликаем «+», а число на странице не меняется.', ask: 'Почему React не перерисовал?', bad: 'let count = 0;\n<button onClick={() => count++}>{count}</button>\n// страница не меняется', good: 'const [count, setCount] = useState(0);\n<button onClick={() => setCount(count + 1)}>{count}</button>', why: 'React перерисовывает только после сеттера. let ещё и обнуляется при каждом вызове.' },
      { title: 'Вызов в onClick', problem: 'Хотели увеличивать счётчик по клику, а React пишет «Too many re-renders».', ask: 'Что передали в onClick?', bad: '<button onClick={setCount(count + 1)}>+</button>\n// Too many re-renders', good: '<button onClick={() => setCount(count + 1)}>+</button>', why: 'Сеттер вызвался прямо при отрисовке → снова отрисовка → снова вызов…' },
      { title: 'Мутация массива', problem: 'Добавили латте в корзину, а страница не обновилась.', ask: 'Почему React не увидел изменение массива?', bad: 'cart.push("Латте");\nsetCart(cart);\n// не перерисовалось', good: 'setCart([...cart, "Латте"]);', why: 'Массив тот же, и React думает, что ничего не изменилось.' },
      { title: 'Ждём новое сразу', problem: 'Увеличили счётчик, а console.log выводит старое значение.', ask: 'Когда появится новое значение?', bad: 'setCount(count + 1);\nconsole.log(count);   // старое!', good: 'const next = count + 1;\nsetCount(next);\nconsole.log(next);', why: 'count это снимок текущего рендера. Новое значение будет в следующем.' },
      { title: '+3 даёт +1', problem: 'Хотели прибавить 3, а счётчик вырос только на 1.', ask: 'Что видят все три вызова?', bad: 'setCount(count + 1);\nsetCount(count + 1);\nsetCount(count + 1);', good: 'setCount((p) => p + 1);\nsetCount((p) => p + 1);\nsetCount((p) => p + 1);', why: 'Все три читают один снимок. Обновлятель получает свежее значение.' },
      { title: 'Хук внутри if', problem: 'Хотели состояние для имени при входе, а React пишет «Rendered more hooks than…».', ask: 'Можно ли вызывать хук внутри if?', bad: 'if (isLoggedIn) {\n  const [name, setName] = useState("");\n}\n// Rendered more hooks than…', good: 'const [name, setName] = useState("");\nif (isLoggedIn) { … }', why: 'Хуки вызывают в начале компонента и всегда в одном порядке.' },
    ],

    practice: {
      joint: {
        title: 'Счётчик и корзина', files: 'src/App.tsx',
        tasks: [
          ['Чашки', 'useState(0)', 'НОВОЕ'],
          ['Не ниже нуля', 'Math.max', 'JS #3'],
          ['+3', 'prev => prev + 1', 'НОВОЕ'],
          ['Меню', 'boolean', 'переключатель'],
          ['Корзина', 'useState<string[]>', 'НОВОЕ: массив'],
          ['Убрать', 'slice / filter', 'без мутаций'],
          ['Размер', 'useState<"S"|"M"|"L">', 'кто успел'],
          ['VIP', '{ ...user }', 'кто успел'],
        ],
      },
      solo: {
        title: 'Панель игрока', files: 'src/App.tsx',
        tasks: [
          ['Здоровье', 'useState(100)', 'число'],
          ['Урон', 'Math.max(0, …)', 'граница'],
          ['Лечение', 'Math.min(100, …)', 'граница'],
          ['Щит', 'boolean', 'переключатель'],
          ['Инвентарь', 'string[]', 'массив'],
          ['Выбросить', 'filter', 'без мутаций'],
          ['Уровень +2', 'prev =>', 'обновлятель'],
          ['Профиль', '{ ...player }', 'объект'],
        ],
      },
    },

    glossary: [
      ['Состояние', 'state', '«стейт»', 'useState(0)'],
      ['Хук', 'hook', '«хук»', 'useState, useEffect'],
      ['Сеттер', 'setter · set function', '«сеттер»', 'setCount'],
      ['Начальное значение', 'initial state', '«инишиал»', 'useState(0)'],
      ['Перерисовка', 're-render', '«ререндер»', 'вызов компонента заново'],
      ['Функция-обновлятель', 'updater function', '«апдейтер»', 'setX((prev) => prev + 1)'],
      ['Снимок', 'snapshot', '«снапшот»', 'count внутри рендера'],
      ['Мутация', 'mutation', '«мутировать»', 'cart.push(x) ✗'],
      ['Без мутаций', 'immutable update', '«иммутабельно»', '[...cart, x]'],
      ['Обработчик события', 'event handler', '«хэндлер»', 'onClick={add}'],
      ['Правила хуков', 'rules of hooks', '«правила хуков»', 'не в if, не в цикле'],
      ['Пакетное обновление', 'batching', '«батчинг»', 'несколько set — один рендер'],
      ['Сравнение', 'reconciliation', '«реконсиляция»', 'старый JSX vs новый'],
      ['Управляет React', 'declarative UI', '«декларативно»', 'state → экран'],
    ],

    summary: [
      ['useState', 'state', ['`const [x, setX] = useState(начальное)`.', 'x: значение текущего рендера.', 'setX: попросить React обновить.']],
      ['Перерисовка', 're-render', ['setX → React снова вызывает компонент.', 'useState отдаёт новое значение.', 'DOM меняется только там, где нужно.']],
      ['События', 'handlers', ['`onClick={handleAdd}`: имя функции.', '`onClick={() => setX(!x)}`: стрелка.', 'Не вызывать сеттер прямо в JSX.']],
      ['Обновлятель', 'prev =>', ['`setX((prev) => prev + 1)`.', 'Нужен, когда новое зависит от старого.', 'Несколько вызовов подряд дают верный итог.']],
      ['Массивы и объекты', 'immutable', ['`setCart([...cart, x])`: добавить.', '`setCart(cart.filter(…))`: удалить.', '`setUser({ ...user, vip: true })`.']],
      ['Типы', 'TS', ['Из начального значения сам.', '`useState<string[]>([])` для пустых.', '`useState<User | null>(null)`.']],
    ],
    exceptions: [
      'Обычная переменная не перерисует страницу.',
      'Сеттер не меняет значение сразу: новое будет в следующем рендере.',
      '`onClick={setX(…)}` вызывает сеттер при отрисовке: бесконечный цикл.',
      'push, splice и присваивание полю это мутации: React их не видит.',
      'Три `setCount(count + 1)` подряд дают +1.',
      'Хуки вызывают в начале компонента, не в if и циклах.',
      'Начальное значение используется один раз, при первом показе.',
      'Для пустого массива тип пишут сами: `useState<string[]>([])`.',
      'У каждого экземпляра компонента своё состояние.',
      'Хуки начинаются с `use` и импортируются из "react".',
    ],
  };
})();
