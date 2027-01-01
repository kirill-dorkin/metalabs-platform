// ═══════════════════════════════════════════════════════════════
//  JavaScript #18 · Практика · ТЗ: меню кофейни из массива
//
//  В HTML пустой список #menu. Меню рисуем из данных.
//  Каждый пишет сам, шаг за шагом, преподаватель помогает.
//  Перед шагом решите: что создать и куда вставить.
//  Код пишите под каждым шагом.
//  «Как:» это заготовка: вместо ___ впишите своё.
//  Шаги 1–5 без кликов. С шага 6 делайте «Действия» по порядку.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ДАННЫЕ (повторяем уроки 9–11) ──────────────────────
// Что: массив const menu из трёх объектов:
//      { name: "Чай", price: 180 }, { name: "Кофе", price: 250 },
//      { name: "Какао", price: 220 }.
//      Найти список #menu. Вывести длину массива.
// Зачем: данные лежат отдельно, в массиве. HTML не знает, сколько
//      там пунктов.
// Как: const menu = [
//        { name: "Чай", price: 180 },
//        … ещё Кофе 250 и Какао 220
//      ];
//      const list = document.querySelector("#menu");
//      console.log(menu.___);
// Проверка: 3



// ── ШАГ 2 · ОДИН LI (новое: createElement) ─────────────────────
// Что: создать li с текстом "Тест". Вывести tagName и текст.
//      Затем вывести, сколько li сейчас в #menu.
// Зачем: увидеть, что созданный элемент ещё не на странице.
// Как: const li = document.___("li");
//      li.textContent = "Тест";
//      console.log(li.tagName, li.textContent);
//      console.log(list.querySelectorAll("li").length);
// Проверка: LI Тест
//           0



// ── ШАГ 3 · ВСТАВИТЬ И УДАЛИТЬ (новое: append, remove) ─────────
// Что: вставить li в #menu, вывести количество li.
//      Потом удалить li, снова вывести количество.
// Зачем: append вставляет на страницу, remove убирает.
// Как: list.___(li);
//      console.log(list.querySelectorAll("li").length);
//      li.___();
//      console.log(list.querySelectorAll("li").length);
// Проверка: 1
//           0



// ── ШАГ 4 · ВСЁ МЕНЮ (новое: отрисовка из данных) ──────────────
// Что: функция renderItem(item): создаёт li, внутри него span с текстом
//      name + " — " + price + " сом", li вставляется в #menu.
//      Вызвать для каждого элемента menu (forEach).
//      Вывести количество li и текст первого span.
// Зачем: функция рисует ОДНУ запись, forEach проходит по всем.
// Как: const renderItem = (item) => {
//        const row = document.createElement("li");
//        const text = document.createElement("span");
//        text.textContent = item.name + " — " + item.price + " сом";
//        row.append(text);
//        list.___(row);
//      };
//      menu.___(renderItem);
//      console.log(list.querySelectorAll("li").length);
//      console.log(list.querySelector("li span").textContent);
// Проверка: 3
//           Чай — 180 сом



// ── ШАГ 5 · ИТОГО ──────────────────────────────────────────────
// Что: функция updateTotal() считает сумму цен из menu и пишет
//      в #total "Итого: … сом". Вызвать и вывести текст #total.
// Зачем: итог считаем по данным, а не по тексту на странице.
// Как: const totalEl = document.querySelector("#total");
//      const updateTotal = () => {
//        let sum = 0;
//        menu.forEach((item) => { sum += item.___; });
//        totalEl.textContent = "Итого: " + sum + " сом";
//      };
//      updateTotal();
//      console.log(totalEl.textContent);
// Проверка: Итого: 650 сом



// ── ШАГ 6 · ДОБАВИТЬ (урок 16: click) ──────────────────────────
// Что: по клику на #add: добавить в menu { name: "Круассан",
//      price: 120 }, нарисовать его (renderItem), обновить итого.
//      Вывести количество li и текст #total.
// Действие: нажмите «Добавить круассан».
// Зачем: меняем данные И рисуем: страница и массив совпадают.
// Как: document.querySelector("#add").addEventListener("click", () => {
//        const item = { name: "Круассан", price: 120 };
//        menu.___(item);
//        renderItem(item);
//        updateTotal();
//        console.log(list.querySelectorAll("li").length, totalEl.textContent);
//      });
// Проверка: 4 Итого: 770 сом



// ── ШАГ 7 · УДАЛИТЬ (новое: кнопка при создании) ───────────────
// Что: в renderItem создать кнопку "✕" (класс del) и вставить в li.
//      По клику: удалить li, вывести "Удалено: " + название.
// Действие: нажмите ✕ у «Кофе».
// Зачем: обработчик вешаем при создании: он помнит свою строчку.
// Как: внутри renderItem, перед list.append(row):
//      const del = document.createElement("button");
//      del.textContent = "✕";
//      del.className = "del";
//      del.addEventListener("click", () => {
//        row.___();
//        console.log("Удалено: " + item.name);
//      });
//      row.append(___);
// Проверка: Удалено: Кофе
// Страница: «Итого» не изменилось. Строку убрали со страницы,
//      а запись в массиве menu осталась. Убирать и там будем
//      в домашнем, шаг 7.



// ── ШАГ 8 · ОЧИСТИТЬ (урок 15: innerHTML) ──────────────────────
// Что: по клику на #clear очистить #menu (innerHTML = "")
//      и вывести количество li.
// Действие: нажмите «Очистить».
// Зачем: пустая строка в innerHTML удаляет всё внутри разом.
// Как: document.querySelector("#clear").addEventListener("click", () => {
//        list.innerHTML = ___;
//        console.log(list.querySelectorAll("li").length);
//      });
// Проверка: 0
// Страница: меню пустое. Массив menu при этом не меняется,
//      поэтому «Итого» прежнее.
