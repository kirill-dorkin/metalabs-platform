/* Тесты кода #2. Тесты компонентов React (урок по выбору).
   Код и ответы терминала на слайдах выполнены настоящим Vitest 5.1.2 с Testing Library 16 (Node 24, React 18). На слайдах одна страница,
   «Скидка по карте»; в проекте и заданиях другие. */
(() => {
  window.LESSON = {
    track: 'plus', n: 5, no: 2, tech: 'Тесты кода', title: 'Тесты компонентов React', standard: 2,
    methods: ['render', 'screen', 'getByRole', 'queryByRole', 'findByText', 'userEvent', 'vi.fn', 'jsdom'],
    materials: {
      joint: { title: 'Практика: список покупок', files: ['src/TASK.ts', 'src/ShoppingList.tsx', 'src/ShoppingList.test.tsx', 'vite.config.ts'] },
      solo: { title: 'Дополнительно: угадай столицу', files: ['src/TASK.ts', 'src/Capital.tsx', 'src/Capital.test.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: погода', files: ['src/TASK.ts', 'src/Weather.tsx', 'src/Weather.test.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Погода»

Страница погоды готова, а сервера для неё ещё нет: его пишет другая команда. Проверьте страницу сейчас, с подставным сервером. По дороге тест найдёт ошибку, вы её исправите и научите страницу помнить город.

Как делать:
1. Скачайте homework.zip, распакуйте и откройте папку в VS Code.
2. В терминале один раз: npm install. Нужен Node.js 22.13 или 24 (node -v покажет версию).
3. Запустите npx vitest: он проверяет код после каждого сохранения. Выход: клавиша q.
4. Тесты пишите в src/Weather.test.tsx. Шаги стоят в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• пустое поле: кнопка выключена;
• набрали город: кнопка включилась;
• погода в Оше: подставной сервер и правильный адрес;
• сервер отказал: 404 и 500;
• нет связи: тест найдёт ошибку, исправьте её;
• страница помнит город: сначала тесты, потом код.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        ['Нарисовать компонент в тесте', 'draw', '`render` рисует компонент, `screen` это вся страница'],
        ['Найти кнопку и поле как человек', 'role', 'Ищем по роли, надписи и подписи, а не по классу'],
        ['Нажать кнопку в тесте', 'user', 'Перед каждым действием `userEvent` стоит `await`'],
        ['Дождаться ответа на странице', 'wait', '`await screen.findByText` ждёт текст до одной секунды'],
        ['Подменить сервер в тесте', 'server', '`vi.fn` делает подставной `fetch` с готовым ответом'],
      ],
    },
    end: { next: 'Тесты кода #3: тесты сервера NestJS.' },

    // «Без кода»: тайный покупатель. Ищет по вывеске, нажимает и ждёт, на кухню не заглядывает
    scene: { main: { steps: [
      { art: 'sign', text: 'ОТКРЫТО', label: 'Ищет вывеску', say: 'В кофейню пришёл тайный покупатель. Дверь он находит по табличке «Открыто», а не по чертежу здания.' },
      { art: 'till', ways: ['Карта', 'Наличные'], pick: 0, label: 'Нажимает и ждёт', say: 'Заказывает чай, нажимает «Карта» и ждёт у окна. Чай появится не сразу, и это нормально.' },
      { art: 'hatch', note: ['чай'], back: 'чай', label: 'Записывает ответ', say: 'Чай дали: проверка пройдена. Какая на кухне плита, он не смотрел. Плиту можно менять, гость не заметит.' },
    ], sum: 'Тест страницы видит и нажимает то же, что человек.', term: 'component test — тест компонента' } },

    slides: [
      { self: 'Тема урока: тесты страниц на React. Тест сам откроет страницу, наберёт текст, нажмёт кнопку и проверит, что появилось.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Спросите: «сколько раз за проект вы открывали страницу и нажимали одну и ту же кнопку, чтобы проверить?» Сегодня это сделает тест.' },
      { self: 'Разминка по урокам React #1 и #3: часть страницы показывают по условию.\n\nСегодня тест будет проверять и то, что на странице есть, и то, чего на ней нет.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>условие</em>', lead: 'Уроки React #1 и #3.', minutes: 1.5,
        code: 'const [count, setCount] = useState(0);\n\nreturn (\n  <main>\n    <button onClick={() => setCount(count + 1)}>+1</button>\n    {count > 0 && <p>Нажали: {count}</p>}\n  </main>\n);',
        question: 'Что на странице до первого нажатия?', choices: ['Кнопка и «Нажали: 0»', 'Только кнопка', 'Кнопка и слово false', 'Ничего'], correct: 1,
        explain: 'count равен 0, условие ложное, и React ничего не рисует на месте абзаца.', notes: 'Голосование. Это понадобится в теме 2: как проверить, что текста НЕТ.' },
      { self: 'Разминка по уроку JavaScript #22: асинхронная функция сразу возвращает промис, а ответ достаёт await.\n\nСегодня await будет почти в каждом тесте.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>await</em>', lead: 'Урок JavaScript #22.', minutes: 1.5,
        code: 'async function getTea() {\n  return "чай";\n}\n\nconst cup = getTea();\nconsole.log(cup);',
        question: 'Что лежит в cup?', choices: ['Строка «чай»', 'undefined', 'Ошибка', 'Промис'], correct: 3,
        explain: 'Без await в переменной обещание, а не ответ. Нужно const cup = await getTea().', notes: 'Голосование. В темах 3 и 4 забытый await станет самой частой ошибкой.' },
      { self: 'Тайный покупатель проверяет кофейню как обычный гость: ищет вывеску, заказывает, ждёт. На кухню он не заглядывает.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Тест React смотрит <em>как гость</em>',
        lead: 'Кофейню проверяет человек, о котором никто не знает.', minutes: 3,
        notes: 'Без кода, 3 минуты. До шагов спросите: «что смотрит проверяющий, который притворился гостем?» На шаге 3: «плиту поменяли, отчёт изменится?» Нет. Так и тест: переписали код внутри компонента, а страница та же, значит, тест должен остаться зелёным.' },

      // ── Тема 1. render и screen
      { self: 'Проверьте себя до объяснения: Vitest запускает тесты в Node.js. Есть ли там страница?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'render и screen', title: 'Есть ли <em>страница</em>?', lead: 'Vitest работает в Node.js, а не в браузере.', minutes: 1.5, lang: 'sh',
        code: '$ node -e "console.log(typeof document)"', question: 'Что выведет Node.js?', choices: ['object', 'html', 'undefined', 'null'], correct: 2,
        explain: 'В Node.js нет окна и нет document. Чтобы нарисовать компонент, тесту нужна страница без браузера.', notes: 'Голосование до объяснения. Напомните: document изучали в JavaScript #15, это страница в браузере.' },
      { self: 'render рисует компонент, как это делает браузер. screen это вся нарисованная страница: в ней тест ищет тексты, кнопки и поля.\n\nСтраницу без браузера даёт пакет jsdom. Его включают одной строкой в vite.config.ts: environment: "jsdom". Без неё тест упадёт с ошибкой document is not defined.\n\ntoBeInTheDocument значит «есть на странице». Это сравнение добавляет пакет jest-dom, его подключает файл src/setup.ts. Там же страницу очищают после каждого теста. В заданиях всё это уже настроено.',
        id: 'draw', focus: [[1, 3], [5, 6], [8, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'render и screen', title: 'Рисуем <em>в тесте</em>',
        lead: 'Компонент рисуется на странице без браузера.', minutes: 3, file: 'src/Card.test.tsx',
        code: 'import { render, screen } from "@testing-library/react";\nimport { expect, test } from "vitest";\nimport { Card } from "./Card";\n\ntest("страница открылась", () => {\n  render(<Card />);\n\n  expect(screen.getByText("Скидка по карте"))\n    .toBeInTheDocument();\n});',
        items: [['Импорт', 'Testing Library: набор для тестов страниц.', 'library — библиотека'], ['render', 'Рисует компонент.', 'render — нарисовать'], ['screen', 'Вся страница, в ней ищем.', 'in the document — на странице']],
        notes: 'Покажите файлы практики: vite.config.ts (environment: "jsdom") и src/setup.ts (сравнения и очистка). Это настройка на весь проект, её пишут один раз. Вживую: поменяйте текст в getByText, в отчёте Testing Library печатает всю страницу, которую увидел тест. Это главная подсказка при ошибках.' },
      { self: 'Попробуйте сами: допишите тест для компонента с приветствием.', type: 'try', tag: 'пропуски', section: 'render и screen', title: 'Допишите <em>проверку</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 1.5,
        code: [['Hello.tsx', 'export function Hello() {\n  return <h1>Привет, Айпери!</h1>;\n}']], file: 'src/Hello.test.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'test("приветствие", () => {\n  ___(<Hello />);\n  expect(___.getByText("___"))\n    .toBeInTheDocument();\n});',
        answer: 'test("приветствие", () => {\n  render(<Hello />);\n  expect(screen.getByText("Привет, Айпери!"))\n    .toBeInTheDocument();\n});',
        lines: [['render', 'рисует компонент.'], ['screen', 'ищем на всей странице.'], ['Привет, Айпери!', 'текст целиком, как на странице.']],
        notes: 'Доп. вопрос: «а если написать getByText("Привет")?» Упадёт: строка сравнивается целиком. Часть текста ищут регулярным выражением: /Привет/.' },

      // ── Тема 2. Ищем как человек
      { self: 'Проверьте себя до объяснения: верстальщик поменял класс кнопки. Страница работает как раньше. Что будет с тестом?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Поиск по роли', title: 'Поменяли <em>класс</em>', lead: 'Кнопка та же, класс был btn-red, стал btn-danger.', minutes: 1.5,
        code: '// стало в компоненте\n<button className="btn-danger">Проверить</button>\n\n// в тесте ищут по старому классу\ndocument.querySelector(".btn-red")',
        question: 'Что будет с тестом?', choices: ['Упадёт, хотя страница работает', 'Пройдёт: кнопка та же', 'Упадёт, и правильно: страница сломана', 'Vitest сам поправит класс'], correct: 0,
        explain: 'Класс человек не видит. Такой тест падает без причины, и ему перестают верить.', notes: 'Голосование до объяснения. Вспомните тайного покупателя: цвет плиты его не касается.' },
      { self: 'Роль говорит, что это за предмет на странице: button (кнопка), heading (заголовок), alert (предупреждение), textbox (поле). Роль кнопки у тега button уже есть, писать её не надо. Имя кнопки это её надпись.\n\nПоле находят по подписи: getByLabelText("Номер карты"). Для этого у поля должен быть label, и это удобно людям с программой чтения с экрана.\n\ngetBy падает, если ничего не нашёл. Чтобы проверить, что чего-то НЕТ, берут queryBy: он вернёт null.',
        id: 'role', focus: [[3, 4], [6, 7], [9, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'Поиск по роли', title: 'Ищем <em>как человек</em>',
        lead: 'По надписи и подписи, а не по классу.', minutes: 3, file: 'src/Card.test.tsx',
        code: 'render(<Card />);\n\n// кнопка с надписью «Проверить»\nscreen.getByRole("button", { name: "Проверить" });\n\n// поле с подписью «Номер карты»\nscreen.getByLabelText("Номер карты");\n\n// предупреждения на странице НЕТ\nexpect(screen.queryByRole("alert")).toBeNull();',
        items: [['getByRole', 'Роль и надпись.', 'role — роль на странице'], ['getByLabelText', 'Поле по его подписи.', 'label — подпись'], ['queryByRole', 'Не нашёл: даёт `null`.', 'query — спросить']],
        notes: 'Вживую: напишите getByRole("button", { name: "Провер" }). Упадёт: имя сравнивается целиком. Зато в отчёте список всех ролей на странице с именами: подсмотрите там. Если группа спросит: для части надписи подойдёт /Провер/.' },
      { self: 'Проверьте себя: после удачного входа поле с паролем должно исчезнуть. Чем это проверить?', type: 'quiz', vote: true, tag: 'проверка', section: 'Поиск по роли', title: 'Поля <em>больше нет</em>', lead: 'После входа поле «Пароль» исчезло.', minutes: 1.5,
        code: '// первая\nexpect(screen.getByLabelText("Пароль")).toBeNull();\n\n// вторая\nexpect(screen.queryByLabelText("Пароль")).toBeNull();', question: 'Какая строка пройдёт, если поля нет?', choices: ['Только первая', 'Только вторая', 'Обе', 'Ни одна'], correct: 1,
        explain: 'getBy не нашёл поле и бросил ошибку раньше expect. queryBy вернул null, его и ждали.', notes: 'Голосование. Напомните урок 1: там change тоже бросала ошибку раньше expect.' },

      // ── Тема 3. userEvent
      { self: 'Проверьте себя до объяснения: код кнопки верный, а await перед нажатием забыли. Что скажет тест?', type: 'quiz', vote: true, tag: 'как думаете', section: 'userEvent', title: 'Забыли <em>await</em>', lead: 'Страница работает, в тесте нажали кнопку.', minutes: 1.5,
        code: 'test("пустой номер", () => {\n  render(<Card />);\n  userEvent.click(screen.getByText("Проверить"));\n\n  expect(screen.getByRole("alert"))\n    .toHaveTextContent("Введите номер");\n});',
        question: 'Что покажет отчёт?', choices: ['Галочку: нажатие было', 'Ошибку: предупреждения на странице нет', 'Ошибку: кнопка не найдена', 'Тест пропущен'], correct: 1,
        explain: 'click возвращает промис. Без await тест пошёл дальше и посмотрел на страницу раньше, чем её нажали.', notes: 'Голосование до объяснения. Напомните разминку: без await в руках обещание.' },
      { self: 'userEvent делает то же, что рука человека: наводит, нажимает, набирает букву за буквой. click нажимает, type набирает текст в поле.\n\nКаждое действие занимает время, поэтому перед ним await, а перед функцией теста async.\n\nТест почти всегда из трёх частей: нарисовали, сделали, проверили. Разделяйте их пустой строкой, так легче читать.',
        id: 'user', focus: [[2, 4], [6, 7], [9, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'userEvent', title: 'Нажимаем <em>и набираем</em>',
        lead: 'Нарисовали, сделали, проверили.', minutes: 3, file: 'src/Card.test.tsx',
        code: 'test("пустой номер", async () => {\n  render(<Card />);\n  const button =\n    screen.getByRole("button", { name: "Проверить" });\n\n  // набрать текст: await userEvent.type(field, "77")\n  await userEvent.click(button);\n\n  expect(screen.getByRole("alert"))\n    .toHaveTextContent("Введите номер");\n});',
        items: [['Нарисовали', 'Нашли кнопку.', 'arrange — подготовить'], ['Сделали', '`click` нажимает, `type` набирает.', 'act — действовать'], ['Проверили', 'Что увидел человек.', 'assert — проверить']],
        notes: 'Вживую: уберите await, покажите ошибку «Unable to find an accessible element with the role "alert"», верните. Спросите: «какой текст теста прочитает человек без знания React?» Такой тест ещё и описание страницы.' },
      { self: 'Попробуйте сами: наберите имя и нажмите кнопку в тесте.', type: 'try', tag: 'пропуски', section: 'userEvent', title: 'Допишите <em>действия</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поле с подписью «Имя»\n// кнопка «Поздороваться»\n// набрали «Бекзат», нажали:\n// на странице «Привет, Бекзат!»']], file: 'src/Greeting.test.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'render(<Greeting />);\n\n___ userEvent.type(screen.___("Имя"), "Бекзат");\nawait userEvent.___(screen.getByText("Поздороваться"));\n\nexpect(screen.getByText("Привет, Бекзат!"))\n  .toBeInTheDocument();',
        answer: 'render(<Greeting />);\n\nawait userEvent.type(screen.getByLabelText("Имя"), "Бекзат");\nawait userEvent.click(screen.getByText("Поздороваться"));\n\nexpect(screen.getByText("Привет, Бекзат!"))\n  .toBeInTheDocument();',
        lines: [['await', 'ждём, пока текст набран.'], ['getByLabelText', 'поле находим по подписи.'], ['click', 'нажимаем кнопку.']],
        notes: 'Доп. вопрос: «почему кнопку тут можно искать и по тексту?» Надпись одна на странице. Надёжнее по роли: вдруг такой же текст появится в абзаце.' },

      // ── Тема 4. findBy
      { self: 'Проверьте себя до объяснения: ответ сервера придёт через 300 миллисекунд, а тест смотрит на страницу сразу. Что он увидит?', type: 'quiz', vote: true, tag: 'как думаете', section: 'findBy', title: 'Ответ <em>ещё в пути</em>', lead: 'Сервер отвечает через 300 миллисекунд.', minutes: 1.5,
        code: 'await userEvent.type(field, "77");\nawait userEvent.click(button);\n\n// сервер ещё думает\nscreen.getByText("Ваша скидка 10%");', question: 'Что найдёт getByText?', choices: ['Ничего: на странице «Ищем карту…»', '«Ваша скидка 10%»', 'Пустую страницу', 'Старый ответ сервера'], correct: 0,
        explain: 'await дождался нажатия, но не ответа сервера. getBy смотрит один раз, не нашёл и упал.', notes: 'Голосование до объяснения. Вспомните гостя: чай появляется в окне не сразу.' },
      { self: 'findBy ищет снова и снова, пока элемент не появится, но не дольше одной секунды. Он возвращает промис, поэтому нужен await.\n\nПока ответа нет, на странице «Ищем карту…». Это тоже можно проверить, обычным getBy.\n\nТри начала у поиска: getBy значит «есть сейчас», queryBy «проверяю, что нет», findBy «появится скоро».',
        id: 'wait', focus: [[1, 1], [3, 5], [7, 9]], type: 'theory', tag: 'тема 4 из 5', section: 'findBy', title: 'Ждём <em>ответа</em>',
        lead: 'findBy ищет, пока не найдёт, но не дольше секунды.', minutes: 2.5, file: 'src/Card.test.tsx',
        code: 'await userEvent.click(button);\n\n// сразу после нажатия\nexpect(screen.getByText("Ищем карту..."))\n  .toBeInTheDocument();\n\n// сервер ответил позже\nexpect(await screen.findByText("Ваша скидка 10%"))\n  .toBeInTheDocument();',
        items: [['Нажали', 'Запрос ушёл на сервер.', 'request — запрос'], ['getBy', 'Есть прямо сейчас.', 'get — взять'], ['findBy', 'Появится скоро, `await`.', 'find — найти']],
        notes: 'Покажите на доске три слова: get (сейчас), query (а вдруг нет), find (подожду). Вживую: поставьте getByText вместо findByText и прочитайте страницу в отчёте: там «Ищем карту...».' },
      { self: 'Проверьте себя: три случая и три вида поиска.', type: 'quiz', vote: true, tag: 'проверка', section: 'findBy', title: 'get, query <em>или find</em>?', lead: 'Товары приходят с сервера через полсекунды.', minutes: 1.5,
        code: 'render(<Shop />);   // «Загрузка...», потом товары\n\n// нужно проверить, что появился «Айран»', question: 'Чем искать «Айран»?', choices: ['screen.getByText', 'screen.queryByText', 'await screen.findByText', 'await screen.getByText'], correct: 2,
        explain: 'Товар появится позже, значит, findBy и await. await перед getBy не помогает: он всё равно смотрит один раз.', notes: 'Голосование. Кто выбрал await getBy: await ждёт промис, а getBy возвращает элемент сразу.' },

      // ── Тема 5. Подмена fetch
      { self: 'Проверьте себя до объяснения: тест ходит на настоящий сервер магазина. Ночью скидку поменяли. Что утром?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Подмена fetch', title: 'Утром <em>тест упал</em>', lead: 'Тест ходит на настоящий сервер. Ночью скидка стала 15%.', minutes: 1.5,
        code: '// вчера прошёл, сегодня упал\nexpect(await screen.findByText("Ваша скидка 10%"))\n  .toBeInTheDocument();', question: 'Что сломалось в коде страницы?', choices: ['Поиск по тексту', 'Запрос на сервер', 'Ничего: изменились данные', 'Показ скидки'], correct: 2,
        explain: 'Код верный, а тест красный. Ещё он упадёт без интернета. Поэтому ответ сервера в тесте подставляют свой.', notes: 'Голосование до объяснения. Спросите: «а как на настоящем сервере проверить ответ 500?» Никак: сервер по заказу не сломаешь.' },
      { self: 'vi.fn делает подставную функцию: она отвечает то, что вы написали, и помнит, с чем её вызвали. vi.stubGlobal ставит её на место настоящего fetch. Компонент ничего не замечает.\n\nResponse.json собирает такой же ответ, какой пришёл бы с сервера. Для ошибки подойдёт new Response("", { status: 404 }).\n\ntoHaveBeenCalledWith проверяет, по какому адресу спросили: вдруг номер карты потерялся.\n\nПосле теста настоящий fetch вернёт строка unstubGlobals: true в vite.config.ts.',
        id: 'server', focus: [[1, 3], [5, 8], [10, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Подмена fetch', title: 'Подставной <em>сервер</em>',
        lead: 'Отвечает то, что нужно тесту.', minutes: 3, file: 'src/Card.test.tsx',
        code: 'const fakeFetch = vi.fn(async () =>\n  Response.json({ sale: 10 }));\nvi.stubGlobal("fetch", fakeFetch);\n\nrender(<Card />);\nconst field = screen.getByLabelText("Номер карты");\nawait userEvent.type(field, "77");\nawait userEvent.click(screen.getByText("Проверить"));\n\nexpect(await screen.findByText("Ваша скидка 10%"))\n  .toBeInTheDocument();\nexpect(fakeFetch).toHaveBeenCalledWith("/api/cards/77");',
        items: [['vi.fn', 'Функция с готовым ответом.', 'mock — подставная функция'], ['Как обычно', 'Компонент ничего не заметил.', 'stub — заглушка'], ['Проверили', 'Ответ и адрес.', 'called with — вызвана с']],
        notes: 'Порядок важен: сначала подмена, потом нажатие. Вживую: поменяйте адрес в компоненте на /api/card/, в отчёте видно, с чем вызвали на самом деле. Спросите: «что этот тест НЕ проверяет?» Что настоящий сервер отвечает именно так. Сервер проверим в следующем уроке.' },
      { self: 'Попробуйте сами: сервер ответил 404, такой карты нет.', type: 'try', tag: 'пропуски', section: 'Подмена fetch', title: 'Карты <em>нет</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// сервер ответил 404:\n// на странице «Карты нет»']], file: 'src/Card.test.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'vi.stubGlobal("___", vi.fn(async () =>\n  new Response("", { status: ___ })));\n\nrender(<Card />);\nawait userEvent.type(screen.getByLabelText("Номер карты"), "5");\nawait userEvent.click(screen.getByText("Проверить"));\n\nexpect(await screen.___("Карты нет")).toBeInTheDocument();',
        answer: 'vi.stubGlobal("fetch", vi.fn(async () =>\n  new Response("", { status: 404 })));\n\nrender(<Card />);\nawait userEvent.type(screen.getByLabelText("Номер карты"), "5");\nawait userEvent.click(screen.getByText("Проверить"));\n\nexpect(await screen.findByText("Карты нет")).toBeInTheDocument();',
        lines: [['fetch', 'подменяем именно его.'], ['404', 'сервер не нашёл карту.'], ['findByText', 'текст появится после ответа.']],
        notes: 'Доп. вопрос: «как проверить 500?» Поменять одно число. На настоящем сервере это полдня работы.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Страница верная, ошибся тест.', minutes: 3, notes: 'Каждую можно показать вживую в папке практики. Приучайте читать в отчёте нарисованную страницу: там видно, что увидел тест.' },
      { type: 'type', project: 'Кнопка «Не нажимать»', tag: 'проект урока', section: 'Практика', title: 'Кнопка <em>«Не нажимать»</em>', lead: 'Большая, красная и обидчивая. Докажите тестами, что характер у неё именно такой.', minutes: 15,
        self: 'Сама страница уже готова, вы пишете к ней тесты.\n\nВ скачанном проекте кнопку можно нажать по-настоящему: npm run dev. Тесты запускает npx vitest run.',
        notes: 'Каждый шаг начинайте со слов «что делает» и «зачем», потом «Старт»: печатают все вместе, на доске видно ход каждого. Ждать всех не нужно: кто не успел, у того шаг допишется сам.\n\nПосле шага 2 спросите: «почему не getByRole?» После шага 5: «где сервер?» Его нет, ответил подставной fetch.\n\nУ себя запустите npm run dev и дайте кому-нибудь нажать кнопку три раза.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP и распакуйте. Нужен Node.js 22.13 или 24: node -v покажет версию. Один раз npm install, потом npx vitest: он останется включённым.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>список покупок</em>',
        lead: 'Нужен Node.js 22.13 или 24: проверьте node -v. В классе шаги 1, 2 и 3, остальное доделайте дома.', minutes: 20,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу. В шаге 3 тест найдёт настоящую ошибку страницы: править нужно ShoppingList.tsx, а не тест. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: страница с одним вопросом. В одном случае ответ можно поменять, хотя не должно быть можно. Найдите этот случай тестом.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>угадай столицу</em>',
        lead: 'Страница задаёт вопрос и принимает один ответ. Найдите, где она даёт передумать.', minutes: 10,
        notes: 'Для тех, кто сделал практику раньше. В шаге 4 следите за порядком: сначала тест с крестиком, потом кнопка «Ещё раз».' },
    ],

    bugs: [
      { title: 'Нажали без await', problem: 'Кнопка работает, а тест не видит предупреждения.', ask: 'Чего не дождался тест?', bad: 'userEvent.click(button);\nexpect(screen.getByRole("alert"))\n  .toBeInTheDocument();', good: 'await userEvent.click(button);\nexpect(screen.getByRole("alert"))\n  .toBeInTheDocument();', why: 'click возвращает промис. Без await тест смотрит на страницу до нажатия.' },
      { title: 'Проверяем, что нет', problem: 'Предупреждения нет, как и нужно, а тест упал: «Unable to find an accessible element with the role "alert"».', ask: 'Какой поиск не падает, когда не нашёл?', bad: 'expect(screen.getByRole("alert"))\n  .toBeNull();', good: 'expect(screen.queryByRole("alert"))\n  .toBeNull();', why: 'getBy обязан найти, иначе бросает ошибку. queryBy возвращает null.' },
      { title: 'findBy без await', problem: '«received value must be an HTMLElement… Received has type: Promise».', ask: 'Что вернул findByText?', bad: 'expect(screen.findByText("Карты нет"))\n  .toBeVisible();', good: 'expect(await screen.findByText("Карты нет"))\n  .toBeVisible();', why: 'findBy возвращает промис. Элемент из него достаёт await.' },
      { title: 'Подмена опоздала', problem: 'Подставной ответ написан, а на странице ошибка сети.', ask: 'Когда компонент вызвал fetch?', bad: 'await userEvent.click(button);\nvi.stubGlobal("fetch", fakeFetch);', good: 'vi.stubGlobal("fetch", fakeFetch);\nawait userEvent.click(button);', why: 'Запрос ушёл во время нажатия. Подмена должна стоять раньше.' },
      { title: 'Один ответ на двоих', problem: 'Первый запрос прошёл, второй упал: «Body has already been read».', ask: 'Сколько раз читают один Response?', bad: 'const answer = Response.json({ sale: 10 });\nconst fakeFetch = vi.fn(async () => answer);', good: 'const fakeFetch = vi.fn(async () =>\n  Response.json({ sale: 10 }));', why: 'Ответ читается один раз. Создавайте новый внутри функции.' },
      { title: 'Часть надписи', problem: 'Кнопка «Проверить карту» на странице есть, а тест её не находит.', ask: 'Как сравнивается name?', bad: 'screen.getByRole("button",\n  { name: "Проверить" });', good: 'screen.getByRole("button",\n  { name: /Проверить/ });', why: 'Строка сравнивается целиком. Часть надписи находит регулярное выражение.' },
    ],

    practice: {
      joint: {
        title: 'Список покупок', files: 'src/TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз <b>npm install</b>, потом <b>npx vitest</b>: он останется включённым', 'Шаг ТЗ → тест → <b>Ctrl+S</b> → сверьте с «Проверкой»'],
        tasks: [
          ['Открылась', 'render, getByRole', '1 passed'],
          ['Покупка', 'type, click, queryBy', '2 passed'],
          ['Пробелы', 'тест найдёт ошибку', '3 passed'],
          ['Список друга', 'vi.fn, findBy', '4 passed'],
          ['Сбой', 'status: 500', '5 passed'],
        ],
      },
      solo: {
        title: 'Угадай столицу', files: 'src/TASK.ts',
        flow: ['Скачайте задание и откройте папку в <b>VS Code</b>', 'В терминале один раз <b>npm install</b>, потом <b>npx vitest</b>', 'Тест → крестик → правите <b>Capital.tsx</b> → галочка'],
        tasks: [
          ['Три кнопки', 'getAllByRole', '1 passed'],
          ['Верно', 'toBeDisabled', '2 passed'],
          ['Неверно', 'ошибка страницы', '3 passed'],
          ['Ещё раз', 'сначала тест', '4 passed'],
        ],
      },
    },

    glossary: [
      ['Тест компонента', 'component test', '«компонент тест»', 'render(<Card />)'],
      ['Нарисовать', 'render', '«рендер»', 'render(<Card />)'],
      ['Страница без браузера', 'jsdom', '«джей-эс-дом»', 'environment: "jsdom"'],
      ['Роль на странице', 'role', '«роль»', 'getByRole("button")'],
      ['Подпись поля', 'label', '«лейбл»', 'getByLabelText("Номер карты")'],
      ['Предупреждение', 'alert', '«алерт»', 'role="alert"'],
      ['Действие человека', 'user event', '«юзер ивент»', 'await userEvent.click(button)'],
      ['Найти сейчас', 'get', '«гет»', 'getByText'],
      ['Проверить, что нет', 'query', '«квери»', 'queryByText'],
      ['Дождаться', 'find', '«файнд»', 'await findByText'],
      ['Подставная функция', 'mock', '«мок»', 'vi.fn(async () => …)'],
      ['Заглушка', 'stub', '«стаб»', 'vi.stubGlobal("fetch", …)'],
    ],

    summary: [
      ['Страница', 'render, screen', ['`render(<Card />)` рисует компонент.', 'Ищем через `screen`.', 'Страницу без браузера даёт `jsdom`.']],
      ['Поиск', 'getByRole', ['Кнопка: `getByRole("button", { name: "Проверить" })`.', 'Поле: `getByLabelText("Номер карты")`.', 'По классу не ищем: человек его не видит.']],
      ['Действия', 'userEvent', ['`await userEvent.click(button)`.', '`await userEvent.type(field, "77")`.', 'Функция теста `async`.']],
      ['Три поиска', 'get, query, find', ['`getBy`: есть сейчас.', '`queryBy`: проверяю, что нет.', '`await findBy`: появится скоро.']],
      ['Сервер', 'vi.fn', ['`vi.fn(async () => Response.json({ sale: 10 }))`.', '`vi.stubGlobal("fetch", fakeFetch)` до нажатия.', 'Ошибка: `new Response("", { status: 500 })`.']],
      ['Проверка', 'jest-dom', ['`toBeInTheDocument()`, `toBeDisabled()`.', '`toHaveTextContent("…")`, `toHaveValue("…")`.', 'Адрес: `toHaveBeenCalledWith("/api/cards/77")`.']],
    ],
    exceptions: [
      'getBy падает, если не нашёл: для «этого нет» берите queryBy.',
      'getByText("Привет") не найдёт «Привет, Айпери!»: строка сравнивается целиком.',
      'Нашлось два одинаковых элемента: getBy падает с «Found multiple elements», берите getAllBy или точную надпись.',
      'findBy ждёт одну секунду, потом падает.',
      'document is not defined: в настройках нет environment: "jsdom".',
      'Invalid Chai property: toBeInTheDocument: не подключён src/setup.ts с jest-dom.',
      'Без очистки (cleanup в src/setup.ts) второй тест увидит и страницу первого.',
      'Подставной fetch не доказывает, что настоящий сервер отвечает так же.',
      'jsdom ничего не показывает: цвета и расположение на странице так не проверить.',
    ],
  };
})();
