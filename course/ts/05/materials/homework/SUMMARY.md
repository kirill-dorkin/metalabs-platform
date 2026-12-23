# TypeScript #5. Классы и ООП — шпаргалка

## Класс (class)
- Чертёж: поля, constructor, методы.
- `new Cart()` создаёт объект.
- `tea instanceof Product` проверит класс.

## this (this)
- Внутри метода это объект, у которого вызвали.
- Поля берут только через `this.`.
- `a.add()`: this это a.

## Модификаторы (access)
- `private`: только внутри класса.
- `readonly`: читать можно, менять нельзя.
- `get count()` читают как поле: `cart.count`.

## Короткая запись (parameter properties)
- `constructor(public title: string) {}`.
- Создаёт и заполняет поле.
- Так пишут сервисы NestJS.

## implements (контракт)
- `class ConsoleLogger implements Logger`.
- Классов по одному интерфейсу много.
- Забыли метод: ошибка.

## DI (внедрение)
- Помощник это параметр конструктора.
- Тип параметра: интерфейс, а не класс.
- В проверке подставляем другой класс.

## Исключения и ловушки
1. Поле класса внутри метода берут только через `this.`.
2. Без `new` класс не вызвать.
3. `private` проверяет только TypeScript: в собранном JS поле видно.
4. `readonly` поле задают при объявлении или в конструкторе.
5. В наследнике `super(…)` пишут первой строкой конструктора.
6. `static` поле принадлежит классу: `Account.count`, не `acc.count`.
7. Классы не поднимаются: сначала объявить, потом `new`.
8. Наружу отдавайте копию приватного массива, а не сам массив.
9. `implements` не добавляет код, а только проверяет.
10. Геттер читают без скобок: `cart.count`, не `cart.count()`.
11. Метод, переданный как колбэк, теряет this: `() => cart.add(x)`.

## Словарь разработчика
| Термин | English | Как говорят | Пример |
|---|---|---|---|
| Класс | class | «класс» | `class Cart {}` |
| Экземпляр | instance | «инстанс» | `new Cart()` |
| Конструктор | constructor | «конструктор» | `constructor(…) {}` |
| Метод | method | «метод» | `cart.add()` |
| Этот объект | this | «зис» | `this.items` |
| Закрытое | private | «приватный» | `private items` |
| Геттер | getter · get | «геттер» | `get count()` |
| Открытое | public | «паблик» | `public title` |
| Только чтение | readonly | «ридонли» | `readonly id` |
| Реализует | implements | «имплементс» | `class A implements I` |
| Наследование | inheritance · extends | «наследование» | `class B extends A` |
| Родитель | super | «супер» | `super(owner)` |
| Статический | static | «статик» | `Account.count` |
| Проверка класса | instanceof | «инстанс оф» | `tea instanceof Product` |
| Инкапсуляция | encapsulation | «инкапсуляция» | `private + методы` |
| Внедрение зависимостей | dependency injection · DI | «ди-ай» | `constructor(private log)` |
