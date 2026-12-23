# JavaScript #11. Объекты — шпаргалка

## Объект (object)
- `{ ключ: значение, … }`: пары через запятую.
- Значение любое: число, строка, массив, объект.
- Порядок свойств не важен.

## Чтение и запись (property access)
- `obj.key` прочитать.
- `obj.key = x` изменить или добавить.
- `delete obj.key` удалить.

## Скобки (brackets)
- `obj["key"]` то же, что `obj.key`.
- `prices[order]`: ключ из переменной.
- `prices.order` ищет ключ «order».

## Вглубь (nested)
- `user.address.city`, `user.hobbies[0]`.
- Свойства нет: `undefined`.
- `?.` вместо TypeError даёт `undefined`.

## Массив объектов (array of objects)
- `menu[1].name`: номер, потом ключ.
- `for (const item of menu)`: каждый объект.
- Так выглядят данные с сервера.

## Все свойства (keys · in)
- `Object.keys(obj)`: массив ключей.
- `"key" in obj`: есть ли ключ.
- `for (const k in obj)`: перебор ключей.

## Исключения и ловушки
1. `obj.key` ищет ключ «key», а не значение переменной `key`. Нужно `obj[key]`.
2. Свойства нет → `undefined`, без ошибки.
3. Свойство у `undefined` → TypeError. Защита: `?.`.
4. Внутри объекта двоеточие и запятые, не `=` и не `;`.
5. Объект в `const` можно менять: `user.age = 16` работает.
6. `for…of` по объекту: ошибка «not iterable».
7. `"a" in { a: 0 }` → `true`: ключ есть, даже если значение 0.
8. Ключи с дефисом или пробелом пишут в кавычках: `{ "font-size": 16 }`.
9. `typeof {}` и `typeof []` оба дают `"object"`.
10. `delete` удаляет свойство целиком, `obj.key = undefined` оставляет ключ.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Объект | object | «объект», «обжект» | `{ name: "Чай" }` |
| Свойство | property | «проперти», «поле» | `user.name` |
| Ключ | key | «ключ», «кей» | `"name"` |
| Значение | value | «значение» | `"Айдай"` |
| Пара ключ-значение | key-value pair | «пара» | `age: 15` |
| Точечная запись | dot notation | «через точку» | `user.age` |
| Скобочная запись | bracket notation | «через скобки» | `user["age"]` |
| Вложенный объект | nested object | «вложенный» | `user.address.city` |
| Опциональная цепочка | optional chaining | «вопрос-точка» | `user.phone?.mobile` |
| Массив объектов | array of objects | «список объектов» | `[{…}, {…}]` |
| Удалить свойство | delete | «делит» | `delete user.age` |
| Есть ли ключ | in operator | «ин» | `"age" in user` |
| Ключи объекта | Object.keys | «обжект кейс» | `Object.keys(user)` |
| Перебор ключей | for…in | «фор ин» | `for (const k in user)` |
