// ═══════════════════════════════════════════════════════════════
//  JavaScript #19 · Практика урока · ТЗ: каталог и корзина
//
//  Мини-проект: всё, что знаем, в одном приложении.
//  Порядок в файле: данные → состояние → элементы → функции →
//  события → первый запуск.
//  Каждый пишет сам, преподаватель помогает. Перед каждым шагом
//  решите: что поменять в данных и что перерисовать.
//  «Как:» это заготовка: вместо ___ впишите своё.
//  Шаги 1–3 без кликов. С шага 4 проверяйте так: сохраните файл,
//  обновите страницу (F5) и выполните «Действия» по порядку,
//  начиная с шага 4: после F5 корзина снова пустая.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ДАННЫЕ И СОСТОЯНИЕ ─────────────────────────────────
// Что: const products — 4 товара:
//      { id: 1, name: "Чай", price: 180, cat: "drinks" }
//      { id: 2, name: "Кофе", price: 250, cat: "drinks" }
//      { id: 3, name: "Круассан", price: 120, cat: "food" }
//      { id: 4, name: "Сэндвич", price: 290, cat: "food" }
//      Состояние: let cart = [] и let filter = "all".
//      Найти #catalog, #cart, #total, #count. Вывести длину products.
// Зачем: данные — const (не меняются), состояние — let (меняется от кликов).
// Как: const products = [
//        { id: 1, name: "Чай", price: 180, cat: "drinks" },
//        … ещё три товара
//      ];
//      let cart = [];
//      let filter = "___";
//      const catalog = document.querySelector("#catalog");
//      … так же cartList (#cart), totalEl (#total), countEl (#count)
//      console.log(products.length);
// Проверка: 4



// ── ШАГ 2 · КАТАЛОГ (урок 18 + урок 12: filter) ────────────────
// Что: renderCatalog(): очистить #catalog, взять товары, подходящие
//      под filter ("all" — все, иначе p.cat === filter), для каждого —
//      карточка article.card: h3 с названием, p с ценой и кнопка
//      "В корзину". Вызвать renderCatalog() и вывести, сколько .card.
// Зачем: render стирает и рисует заново — сколько ни вызывай, без дублей.
// Как: const renderCatalog = () => {
//        catalog.innerHTML = ___;
//        products
//          .filter((p) => filter === "all" || p.cat === filter)
//          .forEach((p) => {
//            const card = document.createElement("article");
//            card.className = "card";
//            … h3 с названием, p с ценой, кнопка «В корзину»
//            card.append(title, price, btn);
//            catalog.___(card);
//          });
//      };
//      renderCatalog();
//      console.log(document.querySelectorAll(".card").length);
// Проверка: 4



// ── ШАГ 3 · КОРЗИНА И СУММА ────────────────────────────────────
// Что: getTotal() — сумма цен в cart (forEach + копилка).
//      renderCart(): очистить #cart, для каждого товара — li с
//      названием и ценой; в #total — "Итого: … сом", в #count — длина
//      cart. Вызвать renderCart() и вывести текст #total.
// Зачем: итог считаем из данных — копилка с нуля (урок 10).
// Как: const getTotal = () => {
//        let sum = ___;
//        cart.forEach((p) => { sum += p.price; });
//        return sum;
//      };
//      const renderCart = () => {
//        cartList.innerHTML = "";
//        cart.forEach((p) => { … li с названием и ценой … });
//        totalEl.textContent = "Итого: " + getTotal() + " сом";
//        countEl.textContent = cart.___;
//      };
//      renderCart();
//      console.log(totalEl.textContent);
// Проверка: Итого: 0 сом



// ── ШАГ 4 · ФИЛЬТР (урок 16: события) ──────────────────────────
// Что: кнопкам .filters button — по клику filter = dataset.cat,
//      у нажатой кнопки класс on (у остальных убрать), renderCatalog(),
//      вывести filter + ": " + количество .card.
// Действие: нажмите «Еда».
// Зачем: клик меняет состояние (filter) и зовёт отрисовку.
// Как: const filterButtons = document.querySelectorAll(".filters button");
//      filterButtons.forEach((b) => {
//        b.addEventListener("click", (event) => {
//          filter = event.target.dataset.___;
//          filterButtons.forEach((x) => x.classList.toggle("on", x === event.target));
//          ___();
//          console.log(filter + ": " + document.querySelectorAll(".card").length);
//        });
//      });
// Проверка: food: 2



// ── ШАГ 5 · В КОРЗИНУ (новое: цикл приложения) ─────────────────
// Что: addToCart(product): положить в cart, renderCart(),
//      вывести: название → cart.length шт., getTotal() сом.
//      В renderCatalog кнопке «В корзину» по клику — addToCart(p).
// Действие: нажмите «В корзину» у «Круассан», потом у «Сэндвич».
// Зачем: круг приложения — поменяли данные, перерисовали страницу.
// Как: const addToCart = (p) => {
//        cart.___(p);
//        ___();
//        console.log(p.name + " → " + cart.length + " шт., " + getTotal() + " сом");
//      };
//      в renderCatalog: btn.addEventListener("click", () => addToCart(p));
// Проверка: Круассан → 1 шт., 120 сом
//           Сэндвич → 2 шт., 410 сом



// ── ШАГ 6 · УДАЛИТЬ ИЗ КОРЗИНЫ ─────────────────────────────────
// Что: в renderCart у каждого li кнопка "✕": по клику убрать товар
//      из cart по номеру (cart = cart.filter(…)), renderCart(),
//      вывести "Удалено: " + название + ", итого " + getTotal().
// Действие: нажмите ✕ у «Круассан» в корзине.
// Зачем: удаляем из данных (а не только со страницы) — иначе товар вернётся.
// Как: в renderCart: cart.forEach((p, index) => { … кнопка del …
//        del.addEventListener("click", () => {
//          cart = cart.___((item, i) => i !== index);
//          renderCart();
//          console.log("Удалено: " + p.name + ", итого " + getTotal());
//        });
//      });
// Проверка: Удалено: Круассан, итого 290



// ── ШАГ 7 · ОЧИСТИТЬ ───────────────────────────────────────────
// Что: по клику на #clear: cart = [], renderCart(),
//      вывести "Корзина пуста: " + (длина cart равна 0).
// Действие: нажмите «Очистить».
// Зачем: новая пустая корзина — и перерисовать.
// Как: document.querySelector("#clear").addEventListener("click", () => {
//        cart = ___;
//        renderCart();
//        console.log("Корзина пуста: " + (cart.length === 0));
//      });
// Проверка: Корзина пуста: true



// ── ШАГ 8 · СНОВА ВСЕ ТОВАРЫ ───────────────────────────────────
// Действие: нажмите «Все».
// Проверка: all: 4
