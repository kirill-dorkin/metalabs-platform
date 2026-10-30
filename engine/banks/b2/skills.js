// Навыки блока 2 — мелкие, конкретные умения внутри тем. По ним видно, что именно проседает.
// advice — что повторить с учеником / группой.
export const SKILLS = {
  // JS 1–2
  'js-vars': { topic: 'j01', title: 'const и let', advice: 'Что меняется — let, что нет — const. Ошибка «Assignment to constant variable».' },
  'js-types': { topic: 'j01', title: 'Типы и typeof', advice: 'Пять простых типов; всё в кавычках — строка; Number() и String().' },
  'js-concat': { topic: 'j01', title: '+ склеивает строки, остальные операторы считают', advice: "Разобрать '5' + 3 и '5' - 3; перед сложением — Number()." },
  // JS 3–4
  'js-math': { topic: 'j02', title: 'Арифметика: %, +=, ++, toFixed, Math.round', advice: 'Остаток от деления, сокращённые операторы, округление и toFixed (возвращает строку).' },
  'js-compare': { topic: 'j02', title: 'Строгое сравнение ===', advice: "=== без приведения типов: '5' === 5 — false." },
  'js-logic': { topic: 'j02', title: '&&, ||, !, ?? и ложные значения', advice: 'Таблица ложных значений; || против ??; && — нужны оба условия.' },
  // JS 5
  'js-if': { topic: 'j03', title: 'if / else if: порядок условий', advice: 'Срабатывает первое истинное — узкие условия выше широких.' },
  'js-switch': { topic: 'j03', title: 'switch, break и тернарный оператор', advice: 'Без break выполнение проваливается в следующий case.' },
  // JS 6–7
  'js-func': { topic: 'j04', title: 'Функции: параметры, return, значения по умолчанию', advice: 'Без return — undefined; параметр по умолчанию; функция возвращает, а не печатает.' },
  'js-arrow': { topic: 'j04', title: 'Стрелочные функции', advice: 'Короткая форма возвращает выражение сама; с фигурными скобками нужен return.' },
  'js-scope': { topic: 'j04', title: 'Область видимости и замыкание', advice: 'Переменные функции не видны снаружи; счётчик через замыкание.' },
  // JS 8
  'js-string-methods': { topic: 'j05', title: 'Методы строк: trim, slice, includes, indexOf', advice: 'Индексы с 0; методы возвращают новую строку — результат сохраняем.' },
  'js-template': { topic: 'j05', title: 'Шаблонные строки', advice: 'Обратные кавычки и ${…} вместо склейки плюсами.' },
  // JS 9–10
  'js-array-basics': { topic: 'j06', title: 'Массивы: индексы, length, push, split, join', advice: 'Последний индекс — length - 1; push/pop/shift/unshift; split и join.' },
  'js-loops': { topic: 'j06', title: 'Циклы: for, for…of, continue', advice: 'Граница цикла i < length; continue пропускает шаг, break выходит.' },
  // JS 11
  'js-objects': { topic: 'j07', title: 'Объекты: точка и квадратные скобки, вложенность', advice: 'obj[key] — когда имя в переменной; несуществующее свойство — undefined.' },
  'js-object-tools': { topic: 'j07', title: 'Object.keys, in, массив объектов', advice: 'Перебор ключей и проверка наличия свойства.' },
  // JS 12–13
  'js-map-filter': { topic: 'j08', title: 'map и filter', advice: 'map — та же длина, filter — отбор. Цепочки filter → map.' },
  'js-reduce': { topic: 'j08', title: 'reduce: свести к одному значению', advice: 'Сумма и среднее через reduce с начальным значением 0.' },
  'js-find-some': { topic: 'j08', title: 'find, some, every', advice: 'find — элемент или undefined; some — хотя бы один; every — все.' },
  'js-copies': { topic: 'j08', title: 'Ссылки и копии, не менять исходные данные', advice: 'Присваивание копирует ссылку; копия — [...arr], {...obj}, map.' },
  // JS 14–15
  'dom-find': { topic: 'j09', title: 'Поиск элементов: querySelector, null, querySelectorAll', advice: 'Не нашлось — null; коллекция перебирается forEach; скрипт с defer.' },
  'dom-change': { topic: 'j09', title: 'Изменение: textContent, classList, dataset', advice: 'Текст пользователя — через textContent; toggle; data-атрибуты через dataset.' },
  // JS 16–17
  'dom-events': { topic: 'j10', title: 'Обработчики событий и делегирование', advice: 'Передаём функцию, а не вызов; event.target.closest для списков.' },
  'dom-forms': { topic: 'j10', title: 'Формы: submit, preventDefault, проверка ввода', advice: 'Порядок: preventDefault → прочитать → проверить → изменить данные → reset.' },
  'dom-input-types': { topic: 'j10', title: 'Значения полей — строки', advice: 'input.value всегда строка; Number() перед расчётами.' },
  // JS 18–19
  'dom-create': { topic: 'j11', title: 'createElement → заполнить → append', advice: 'Создать, заполнить через textContent, вставить; удаление remove().' },
  'dom-render': { topic: 'j11', title: 'Состояние и render', advice: 'Источник правды — массив; после изменения — стереть и нарисовать заново.' },
  // JS 20–21
  'js-destructuring': { topic: 'j12', title: 'Деструктуризация, spread и rest', advice: 'Переименование price: cost, [first] из массива, ...rest в параметрах.' },
  'js-modules': { topic: 'j12', title: 'Модули: import и export', advice: 'Именованный — в скобках, default — без; type="module".' },
  // JS 22–23
  'js-async': { topic: 'j13', title: 'Порядок выполнения, Promise, async / await', advice: 'Синхронный код → промисы → таймеры; async-функция всегда возвращает Promise.' },
  'js-fetch': { topic: 'j13', title: 'fetch, res.ok, JSON, try / catch', advice: 'Два await; 404 — не исключение, проверяем res.ok; JSON.parse / stringify.' },
  // JS 24
  'js-storage': { topic: 'j14', title: 'localStorage и JSON', advice: 'Хранятся строки; JSON.stringify / parse; || [] при первом заходе.' },
  'js-state-cycle': { topic: 'j14', title: 'Цикл: состояние → отрисовка → сохранение', advice: 'После каждого изменения — render() и save().' },
  // TS 1–2
  'ts-annotations': { topic: 'ts1', title: 'Аннотации, вывод типов, any и unknown', advice: 'Где писать типы, а где TypeScript выведет сам; unknown вместо any.' },
  'ts-interface': { topic: 'ts1', title: 'interface: ? и readonly, Record', advice: 'Описать объект товара: необязательные и неизменяемые поля.' },
  // TS 3–4
  'ts-union': { topic: 'ts2', title: 'Union, литеральные типы и сужение', advice: "Статусы как 'new' | 'paid'; typeof и switch уточняют тип; never для полноты." },
  'ts-functions': { topic: 'ts2', title: 'Типы функций, дженерики, Partial / Pick / Omit', advice: 'Типы параметров и результата; <T> сохраняет тип; служебные типы.' },
  // TS 5–6
  'ts-classes': { topic: 'ts3', title: 'Классы: private, readonly, implements', advice: 'Состояние в private-поле, работа через методы; implements — договор с интерфейсом.' },
  'ts-dom-fetch': { topic: 'ts3', title: 'TypeScript в браузере: null у DOM, fetch с типами', advice: 'Проверка на null перед работой с элементом; Promise<T[]>; данные снаружи проверяем.' },
};

// Вопрос → навык (или несколько)
export const QUESTION_SKILLS = {
  'j01-const': 'js-vars', 'j01-typeof': 'js-types', 'j01-concat': 'js-concat', 'j01-number': ['js-types', 'js-concat'], 'j01-reassign': 'js-vars',
  'j02-mod': 'js-math', 'j02-strict': 'js-compare', 'j02-falsy': 'js-logic', 'j02-ops': 'js-math', 'j02-nullish': 'js-logic', 'j02-tofixed': 'js-math', 'j02-logic': 'js-logic',
  'j03-ternary': 'js-switch', 'j03-elseif': 'js-if', 'j03-switch': 'js-switch', 'j03-order': 'js-if',
  'j04-return': 'js-func', 'j04-param': 'js-func', 'j04-default': 'js-func', 'j04-closure': 'js-scope', 'j04-arrow': 'js-arrow', 'j04-scope': 'js-scope',
  'j05-template': 'js-template', 'j05-index': 'js-string-methods', 'j05-chain': 'js-string-methods', 'j05-search': 'js-string-methods', 'j05-immutable': 'js-string-methods',
  'j06-push': 'js-array-basics', 'j06-last': 'js-array-basics', 'j06-loop': 'js-loops', 'j06-split': 'js-array-basics', 'j06-off-by-one': 'js-loops',
  'j07-bracket': 'js-objects', 'j07-nested': 'js-objects', 'j07-keys': 'js-object-tools', 'j07-key-var': 'js-objects',
  'j08-map-length': 'js-map-filter', 'j08-copy': 'js-copies', 'j08-choose': ['js-map-filter', 'js-reduce', 'js-find-some'], 'j08-chain': ['js-map-filter', 'js-reduce'], 'j08-some': 'js-find-some', 'j08-reference': 'js-copies', 'j08-map-return': ['js-map-filter', 'js-arrow'],
  'j09-null': 'dom-find', 'j09-all': 'dom-find', 'j09-dataset': 'dom-change', 'j09-text-html': 'dom-change', 'j09-classlist': 'dom-change', 'j09-defer': 'dom-find',
  'j10-handler': 'dom-events', 'j10-prevent': 'dom-forms', 'j10-delegation': 'dom-events', 'j10-input-number': 'dom-input-types', 'j10-submit-order': 'dom-forms',
  'j11-create': 'dom-create', 'j11-render': 'dom-render', 'j11-state': 'dom-render', 'j11-string-sum': 'dom-input-types',
  'j12-import': 'js-modules', 'j12-module': 'js-modules', 'j12-destructure': 'js-destructuring', 'j12-rest': 'js-destructuring', 'j12-default-import': 'js-modules',
  'j13-await': 'js-async', 'j13-json': 'js-fetch', 'j13-order': 'js-async', 'j13-two-await': 'js-fetch', 'j13-res-ok': 'js-fetch', 'j13-pending': 'js-async',
  'j14-strings': 'js-storage', 'j14-roundtrip': 'js-storage', 'j14-first-visit': 'js-storage', 'j14-not-saved': 'js-state-cycle',
  'ts1-when': 'ts-annotations', 'ts1-optional': 'ts-interface', 'ts1-record': 'ts-interface', 'ts1-errors': 'ts-interface', 'ts1-unknown': 'ts-annotations', 'ts1-infer': 'ts-annotations',
  'ts2-union': 'ts-union', 'ts2-generic': 'ts-functions', 'ts2-narrow': 'ts-union', 'ts2-utility': 'ts-functions', 'ts2-never': 'ts-union',
  'ts3-private': 'ts-classes', 'ts3-implements': 'ts-classes', 'ts3-dom-null': 'ts-dom-fetch', 'ts3-class': 'ts-classes', 'ts3-fetch': 'ts-dom-fetch',
  // запасные
  'j01-alt-typeof': 'js-types', 'j03-alt-ternary': 'js-switch', 'j04-alt-arrow-braces': 'js-arrow', 'j05-alt-replace': 'js-string-methods', 'j07-alt-for-in': 'js-object-tools',
  'j09-alt-textcontent': 'dom-change', 'j10-alt-input-event': 'dom-events', 'j11-alt-remove': 'dom-create', 'j12-alt-spread-object': 'js-destructuring', 'j13-alt-promise-all': 'js-async',
  'j14-alt-remove-item': 'js-storage', 'ts1-alt-annotation': 'ts-annotations', 'ts2-alt-generic-type': 'ts-functions', 'ts3-alt-readonly': 'ts-classes',
};

// Критерий практики → навык
export const CHECK_SKILLS = {
  'p1-receipt:line': 'js-func', 'p1-receipt:total': 'js-reduce', 'p1-receipt:service': 'js-math', 'p1-receipt:text': 'js-template', 'p1-receipt:pure': 'js-copies',
  'p2-grades:avg': 'js-reduce', 'p2-grades:best': 'js-reduce', 'p2-grades:failing': 'js-map-filter', 'p2-grades:with-avg': 'js-map-filter', 'p2-grades:pure': 'js-copies', 'p2-grades:methods': 'js-map-filter',
  'p3-counter:plus': 'dom-events', 'p3-counter:total': 'dom-change', 'p3-counter:minus': 'js-if', 'p3-counter:fav-class': 'dom-change', 'p3-counter:fav-text': 'dom-change', 'p3-counter:listener': 'dom-events',
  'p4-order-form:prevent': 'dom-forms', 'p4-order-form:empty': 'dom-forms', 'p4-order-form:add': 'dom-create', 'p4-order-form:clear': 'dom-forms', 'p4-order-form:qty': 'dom-input-types', 'p4-order-form:create': 'dom-create',
  'p5-catalog:get': 'js-fetch', 'p5-catalog:ok': 'js-fetch', 'p5-catalog:filter': 'js-map-filter', 'p5-catalog:render': 'dom-render', 'p5-catalog:error': 'js-fetch', 'p5-catalog:rerender': 'dom-render',
  'p6-orders-ts:union': 'ts-union', 'p6-orders-ts:interface': 'ts-interface', 'p6-orders-ts:next': 'ts-union', 'p6-orders-ts:sum': 'ts-functions', 'p6-orders-ts:signatures': 'ts-functions', 'p6-orders-ts:class': 'ts-classes', 'p6-orders-ts:private': 'ts-classes',
};
