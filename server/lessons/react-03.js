/* React #3. Состояние: useState */
(() => {
  const CODE = 'function Counter() {\n  const [count, setCount] = useState(0);\n\n  function add() {\n    setCount(count + 1);\n  }\n\n  return (\n    <div>\n      <p>Чашек: {count}</p>\n      <button onClick={add}>+</button>\n    </div>\n  );\n}';
  const R = [
    { line: [1, 2], render: 1, mem: '0', ui: '0', ev: 'Первый показ', say: 'React вызывает функцию Counter. `useState(0)` — «запомни 0 для этого компонента». В переменную count пришло 0.', term: 'state — состояние' },
    { line: [9, 10, 11, 12, 13], render: 1, mem: '0', ui: '0', ev: 'JSX → страница', say: 'Функция вернула JSX — React нарисовал «Чашек: 0».' },
    { line: [4, 5], render: 1, mem: '0 → 1', ui: '0', ev: 'клик «+»', click: true, say: 'Клик. `setCount(1)` — не меняет count сразу! Он просит React: «запомни 1 и перерисуй».', term: 'setState — запрос на обновление' },
    { line: [1, 2], render: 2, mem: '1', ui: '0', ev: 'Повторный вызов', say: 'React СНОВА вызывает Counter. Теперь `useState` отдаёт 1 — запомненное значение.', term: 're-render — повторная отрисовка' },
    { line: [9, 10, 11, 12, 13], render: 2, mem: '1', ui: '1', ev: 'обновили DOM', say: 'Новый JSX сравнили со старым — React поменял на странице только число. Остальное не трогал.', term: 'reconciliation — сравнение' },
  ];

  window.LESSON = {
    track: 'react', n: 3, title: 'Состояние: useState',
    methods: ['useState', 'setCount', 'onClick'],
    materials: {
      joint: { title: 'Вместе: счётчик и корзина кофейни', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      solo: { title: 'Самостоятельно: панель игрока', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: счётчик и корзина', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Счётчик и корзина»

Делаем интерактивную карточку товара и корзину на useState: количество с ограничениями, выбор размера, избранное, корзина-массив с добавлением и удалением, промокод в объекте состояния. Всё — без мутаций.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• состояние-число: количество от 1 до 10;
• состояние-строка и boolean: размер и избранное;
• состояние-массив: корзина, добавить и удалить без мутаций;
• функция-обновлятель setX((prev) => …);
• состояние-объект и вычисляемый итог.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Память<br><span>компонента</span>',
      sub: 'useState хранит данные, которые меняются: счётчики, корзины, переключатели. Поменяли состояние — React сам перерисовал страницу.',
      pills: ['useState', '[count, setCount]', 'onClick', 'перерисовка', 'prev => prev + 1', 'без мутаций'],
      console: [['useState(0)', '[0, setCount]', 'array'], ['setCount(1)', 'перерисовать', 'undefined'], ['count', '1 — после рендера', 'number'], ['setCart([...cart, x])', 'новый массив', 'array']],
      input: 'const [count, setCount] = useState(0);',
      caption: 'state',
    },
    end: {
      h1: 'Меняем состояние —<br><em>React рисует заново.</em>',
      p: 'useState — значение и функция замены. Сеттер просит React перерисовать компонент. Массивы и объекты — только новые копии, «от текущего» — через prev =>.',
      tags: ['const [x, setX] = useState(0)', 'onClick={() => setX(x + 1)}', 'setX((prev) => prev + 1)', 'setCart([...cart, item])', 'setUser({ ...user, vip: true })'],
      next: 'списки и ключи — рисуем массивы через map и фильтруем их.',
    },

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
        code: 'const [count, setCount] = useState(0);\nconst [cart, setCart] = useState<string[]>([]);\n\n// − не ниже нуля\nsetCount(Math.max(0, count - 1));\n\n// +3 — функция-обновлятель\nsetCount((prev) => prev + 1);\nsetCount((prev) => prev + 1);\nsetCount((prev) => prev + 1);\n\n// массив — новая копия\nsetCart([...cart, "Латте"]);\nsetCart(cart.slice(0, -1));',
        realCode: 'var count=0,cart=[];var c=document.querySelector("#count"),k=document.querySelector("#cart");function render(){c.textContent="Чашек: "+count;k.textContent=cart.length?"Корзина: "+cart.join(", "):"Корзина пуста"}'
          + 'document.querySelector("#plus").onclick=function(){count=count+1;render();console.log("setCount →",count)};document.querySelector("#minus").onclick=function(){count=Math.max(0,count-1);render();console.log("setCount →",count)};'
          + 'document.querySelector("#plus3").onclick=function(){count+=3;render();console.log("prev → prev + 1 (×3) →",count)};document.querySelector("#addLatte").onclick=function(){cart=cart.concat(["Латте"]);render();console.log("setCart →",cart.length)};document.querySelector("#addRaf").onclick=function(){cart=cart.concat(["Раф"]);render();console.log("setCart →",cart.length)};'
          + 'document.querySelector("#pop").onclick=function(){cart=cart.slice(0,-1);render();console.log("setCart →",cart.length)};render();',
        flash: { 'setCount →': [1, 5], 'prev': [7, 10], 'setCart': [12, 14] }, hint: 'Нажимайте кнопки — смотрите, какая строка сработала', zoom: 1.15,
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['setCount(count + 1) ×3 в одном клике', '+1, а не +3', 'number'], ['setCount(p => p + 1) ×3', '+3', 'number'], ['count++ вместо setCount', 'страница не обновится', 'error'], ['cart.push(x); setCart(cart)', 'не перерисует — тот же массив', 'error'],
          ['setCart([...cart, x])', '✓ новый массив', 'array'], ['log(count) после setCount', 'старое значение', 'number'], ['useState внутри if', '✗ правило хуков', 'error'], ['useState<string[]>([])', 'массив строк', 'array']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #3. Центральный урок React: состояние. До сих пор страница была статичной. Сейчас — интерактив. Главная мысль: setState не меняет переменную, а запускает новую отрисовку. План: 5 — разминка, 35 — теория с перерисовкой, 30 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Почему <em>не работает</em>?', lead: 'Попытка без useState.', minutes: 3,
        code: 'function Counter() {\n  let count = 0;\n  return (\n    <button onClick={() => { count++; console.log(count); }}>\n      Чашек: {count}\n    </button>\n  );\n}', question: 'Что увидим после трёх кликов?', choices: ['Чашек: 3', 'Чашек: 0, а в консоли 1, 2, 3', 'Ошибку', 'Чашек: 1'], correct: 1,
        explain: 'Переменная меняется, но React не знает, что надо перерисовать. Да и при перерисовке `let count = 0` снова обнулит. Нужна память компонента — useState.', notes: '' },
      { type: 'theory', tag: 'useState', section: 'useState', title: 'useState — <em>память компонента</em>', lead: 'Значение, которое живёт между перерисовками.', minutes: 4,
        code: 'import { useState } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  //     значение  функция    начальное\n\n  return (\n    <div>\n      <p>Чашек: {count}</p>\n      <button onClick={() => setCount(count + 1)}>+</button>\n    </div>\n  );\n}',
        items: [['Пара [x, setX]', 'Деструктуризация массива (JS #20): значение и функция-сеттер.', 'state + setter'], ['Начальное значение', 'Только при первом показе. Дальше React помнит своё.', 'initial state'], ['setX → перерисовка', 'Вызвали сеттер — React снова вызывает компонент с новым значением.', 're-render']],
        notes: 'Имена — по соглашению: [count, setCount], [isOpen, setIsOpen], [cart, setCart].' },
      { type: 'rerender', tag: 'перерисовка', section: 'useState', title: 'Что делает React <em>после клика</em>', lead: 'Пошагово: от setCount до новой страницы.', minutes: 5, notes: 'Главное на шаге 3: count НЕ стал 1 сразу. Он станет 1 только при следующем вызове функции.' },
      { type: 'theory', tag: 'события', section: 'События', title: 'События в <em>React</em>', lead: 'onClick, onChange — передаём функцию.', minutes: 3,
        code: 'function handleAdd() {\n  setCount(count + 1);\n}\n\n<button onClick={handleAdd}>+</button>              // ✓ функция\n<button onClick={() => setCount(count - 1)}>−</button>   // ✓ стрелка\n<button onClick={setCount(count + 1)}>+</button>   // ✗ вызов сразу!\n\n<button onClick={(e) => console.log(e.type)}>…</button>\n// e — событие React, тип выводится сам',
        items: [['onClick={fn}', 'Передаём саму функцию — React вызовет её при клике.', 'event handler'], ['Стрелка для аргументов', '`() => setCount(count - 1)` — вызов отложен до клика.', 'arrow wrapper'], ['camelCase', 'onClick, onChange, onSubmit — не onclick.', 'synthetic events']],
        notes: 'onClick={setCount(count + 1)} — бесконечный цикл: вызов при отрисовке → перерисовка → вызов…' },
      { type: 'theory', tag: 'обновлятель', section: 'Тонкости', title: 'prev => — <em>от текущего</em>', lead: 'Когда новое значение зависит от старого.', minutes: 3,
        code: 'function addThree() {\n  setCount(count + 1);   // count = 0 → 1\n  setCount(count + 1);   // count всё ещё 0 → 1\n  setCount(count + 1);   // → 1  ✗ итог +1\n}\n\nfunction addThreeRight() {\n  setCount((prev) => prev + 1);   // 0 → 1\n  setCount((prev) => prev + 1);   // 1 → 2\n  setCount((prev) => prev + 1);   // 2 → 3 ✓\n}',
        items: [['count — снимок', 'Внутри одного рендера count не меняется.', 'snapshot — снимок'], ['prev =>', 'React передаёт самое свежее значение.', 'updater function'], ['Правило', 'Новое значение из старого — пишите через prev.', 'functional update']],
        notes: 'Аналогия: фото счётчика. Как бы вы ни смотрели на фото, на нём 0, пока не сделаете новое.' },
      { type: 'theory', tag: 'массивы и объекты', section: 'Тонкости', title: 'Массивы и объекты — <em>только копии</em>', lead: 'React сравнивает ссылки: тот же массив — «ничего не поменялось».', minutes: 4,
        code: 'const [cart, setCart] = useState<string[]>([]);\n\ncart.push("Латте");            // ✗ мутация — React не заметит\nsetCart(cart);\n\nsetCart([...cart, "Латте"]);   // ✓ добавить\nsetCart(cart.filter((x) => x !== "Раф"));   // ✓ удалить\n\nconst [user, setUser] = useState({ name: "Гость", vip: false });\nsetUser({ ...user, vip: true });          // ✓ изменить поле',
        items: [['Новая ссылка', 'React проверяет «тот же объект?». Мутация = тот же → не перерисует.', 'reference equality — JS #13'], ['Добавить / удалить', '`[...arr, x]`, `arr.filter(…)`.', 'immutable update'], ['Изменить поле', '`{ ...obj, поле: значение }`.', 'object spread']],
        notes: 'Тут окупается JS #13 и TS #4: копии и spread — каждый день в React.' },
      { type: 'play', demo: 'counter', tag: 'попробуйте', section: 'Тонкости', title: 'Счётчик и корзина — <em>вживую</em>', lead: 'Нажимайте — подсвечивается сработавший код.', minutes: 4, say: 'Каждое нажатие: сеттер → новое значение → перерисовка.', term: 'setState → re-render', notes: 'Пусть ученики предсказывают результат «+3» до нажатия.' },
      { type: 'theory', tag: 'типы', section: 'TypeScript', title: 'useState и <em>типы</em>', lead: 'Обычно тип выводится. Иногда — указываем.', minutes: 2,
        code: 'const [count, setCount] = useState(0);          // number — вывел сам\nconst [isOpen, setIsOpen] = useState(false);    // boolean\n\nconst [cart, setCart] = useState<string[]>([]); // [] — тип не понять\nconst [size, setSize] = useState<"S" | "M" | "L">("M");\nconst [user, setUser] = useState<User | null>(null);\n\nsetCount("5");   // ✗ TS: string → number',
        items: [['Вывод из начального', '0 → number, false → boolean.', 'inference'], ['Пустой массив / null', 'Указываем: `useState<Product[]>([])`.', 'generic — TS #4'], ['Литералы', 'Только допустимые значения — TS #3.', 'literal union']],
        notes: 'useState — дженерик из TS #4. Ребята уже это знают.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главное: +1 вместо +3 и мутация массива.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не обновляется</em>?', lead: 'Классика useState.', minutes: 4, notes: 'Пусть угадывают причину до открытия.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>счётчик и корзина</em>', lead: 'Число, boolean, строка, массив и объект в состоянии.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>панель игрока</em>', lead: 'Здоровье, уровень, инвентарь — всё в состоянии.', minutes: 15, notes: 'Спрашивайте: «как изменить, не мутируя?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: счётчик и корзина на useState.' },
    ],

    bugs: [
      { title: 'Обычная переменная', problem: 'Кликаем «+», а число на странице не меняется.', ask: 'Почему React не перерисовал?', bad: 'let count = 0;\n<button onClick={() => count++}>{count}</button>\n// страница не меняется', good: 'const [count, setCount] = useState(0);\n<button onClick={() => setCount(count + 1)}>{count}</button>', why: 'React перерисовывает только после сеттера. let ещё и обнуляется при каждом вызове.' },
      { title: 'Вызов в onClick', problem: 'Хотели увеличивать счётчик по клику, а React пишет «Too many re-renders».', ask: 'Что передали в onClick?', bad: '<button onClick={setCount(count + 1)}>+</button>\n// Too many re-renders', good: '<button onClick={() => setCount(count + 1)}>+</button>', why: 'Сеттер вызвался прямо при отрисовке → снова отрисовка → снова вызов…' },
      { title: 'Мутация массива', problem: 'Добавили латте в корзину, а страница не обновилась.', ask: 'Почему React не увидел изменение массива?', bad: 'cart.push("Латте");\nsetCart(cart);\n// не перерисовалось', good: 'setCart([...cart, "Латте"]);', why: 'Тот же массив — React думает, что ничего не изменилось.' },
      { title: 'Ждём новое сразу', problem: 'Увеличили счётчик, а console.log выводит старое значение.', ask: 'Когда появится новое значение?', bad: 'setCount(count + 1);\nconsole.log(count);   // старое!', good: 'const next = count + 1;\nsetCount(next);\nconsole.log(next);', why: 'count — снимок текущего рендера. Новое значение будет в следующем.' },
      { title: '+3 даёт +1', problem: 'Хотели прибавить 3, а счётчик вырос только на 1.', ask: 'Что видят все три вызова?', bad: 'setCount(count + 1);\nsetCount(count + 1);\nsetCount(count + 1);', good: 'setCount((p) => p + 1);\nsetCount((p) => p + 1);\nsetCount((p) => p + 1);', why: 'Все три читают один снимок. Обновлятель получает свежее значение.' },
      { title: 'Хук внутри if', problem: 'Хотели состояние для имени при входе, а React пишет «Rendered more hooks than…».', ask: 'Можно ли вызывать хук внутри if?', bad: 'if (isLoggedIn) {\n  const [name, setName] = useState("");\n}\n// Rendered more hooks than…', good: 'const [name, setName] = useState("");\nif (isLoggedIn) { … }', why: 'Хуки — всегда в начале компонента и всегда в одном порядке.' },
    ],

    practice: {
      joint: {
        title: 'Счётчик и корзина', files: 'src/App.tsx',
        tasks: [
          ['Чашки', 'useState(0)', 'НОВОЕ'],
          ['Не ниже нуля', 'Math.max', 'JS #3'],
          ['Меню', 'boolean', 'переключатель'],
          ['Размер', 'useState<"S"|"M"|"L">', 'TS #3'],
          ['Корзина', 'useState<string[]>', 'НОВОЕ: массив'],
          ['Убрать', 'slice / filter', 'без мутаций'],
          ['+3', 'prev => prev + 1', 'НОВОЕ'],
          ['VIP', '{ ...user }', 'объект'],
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
      ['useState', 'state', ['`const [x, setX] = useState(начальное)`.', 'x — значение текущего рендера.', 'setX — попросить React обновить.']],
      ['Перерисовка', 're-render', ['setX → React снова вызывает компонент.', 'useState отдаёт новое значение.', 'DOM меняется только там, где нужно.']],
      ['События', 'handlers', ['`onClick={handleAdd}` — функция.', '`onClick={() => setX(x + 1)}` — с аргументом.', 'Не вызывать сеттер прямо в JSX.']],
      ['Обновлятель', 'prev =>', ['`setX((prev) => prev + 1)`.', 'Нужен, когда новое зависит от старого.', 'Несколько вызовов подряд — правильно.']],
      ['Массивы и объекты', 'immutable', ['`setCart([...cart, x])` — добавить.', '`setCart(cart.filter(…))` — удалить.', '`setUser({ ...user, vip: true })`.']],
      ['Типы', 'TS', ['Из начального значения — сам.', '`useState<Product[]>([])` для пустых.', '`useState<User | null>(null)`.']],
    ],
    exceptions: [
      'Обычная переменная не перерисует страницу.',
      'Сеттер не меняет значение сразу — только в следующем рендере.',
      '`onClick={setX(…)}` — вызов при отрисовке, бесконечный цикл.',
      'push / splice / присваивание полю — мутации, React их не видит.',
      'Три `setCount(count + 1)` подряд дают +1.',
      'Хуки — только на верхнем уровне компонента, не в if и циклах.',
      'Начальное значение используется один раз — при первом показе.',
      'Пустой массив в useState — укажите тип: `useState<string[]>([])`.',
      'У каждого экземпляра компонента — своё состояние.',
      'Хуки начинаются с `use` и импортируются из "react".',
    ],
  };
})();
