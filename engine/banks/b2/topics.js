// Темы блока 2 = группы уроков JavaScript (1–24) и TypeScript (1–6). По ним строится вся аналитика.
// lesson — подпись в отчётах: «урок JS 3–4».
export const TOPICS = [
  { id: 'j01', lesson: 'JS 1–2', title: 'Переменные и типы данных', hint: 'console.log, const и let, typeof, строки и склейка, Number и String' },
  { id: 'j02', lesson: 'JS 3–4', title: 'Операторы, сравнения и логика', hint: '%, +=, ++, Math, toFixed, ===, &&, ||, !, ??, ложные значения' },
  { id: 'j03', lesson: 'JS 5', title: 'Условия', hint: 'if / else if / else, тернарный оператор, switch и break' },
  { id: 'j04', lesson: 'JS 6–7', title: 'Функции и область видимости', hint: 'параметры, return, значения по умолчанию, стрелочные функции, замыкание-счётчик' },
  { id: 'j05', lesson: 'JS 8', title: 'Строки', hint: 'length, индексы, trim, toUpperCase, slice, includes, replace, шаблонные строки' },
  { id: 'j06', lesson: 'JS 9–10', title: 'Массивы и циклы', hint: 'push, pop, includes, join, split, for, for…of, while, break, continue' },
  { id: 'j07', lesson: 'JS 11', title: 'Объекты', hint: 'ключ — значение, точка и скобки, вложенность, массив объектов, Object.keys' },
  { id: 'j08', lesson: 'JS 12–13', title: 'Методы массивов', hint: 'forEach, map, filter, reduce, find, some, every, ссылки и копии, spread' },
  { id: 'j09', lesson: 'JS 14–15', title: 'DOM: поиск и изменение', hint: 'querySelector, null, querySelectorAll, textContent, innerHTML, classList, data-атрибуты' },
  { id: 'j10', lesson: 'JS 16–17', title: 'События и формы', hint: 'addEventListener, event.target, input, submit и preventDefault, проверка ввода' },
  { id: 'j11', lesson: 'JS 18–19', title: 'Создание элементов и состояние', hint: 'createElement, append, remove, render из массива, корзина' },
  { id: 'j12', lesson: 'JS 20–21', title: 'Деструктуризация и модули', hint: 'деструктуризация, spread и rest, import / export, type="module"' },
  { id: 'j13', lesson: 'JS 22–23', title: 'Асинхронность и fetch', hint: 'setTimeout, Promise, async / await, try / catch, fetch, JSON, res.ok' },
  { id: 'j14', lesson: 'JS 24', title: 'Состояние и localStorage', hint: 'состояние → отрисовка → сохранение, JSON.stringify / parse' },
  { id: 'ts1', lesson: 'TS 1–2', title: 'Типы, type и interface', hint: 'аннотации, вывод типов, any и unknown, interface, ? и readonly, Record' },
  { id: 'ts2', lesson: 'TS 3–4', title: 'Union, сужение и дженерики', hint: 'литеральные типы, сужение, размеченное объединение, колбэки, <T>, Partial, Pick' },
  { id: 'ts3', lesson: 'TS 5–6', title: 'Классы и TS в браузере', hint: 'class, private, readonly, implements, типы DOM и событий, fetch с типами' },
];
