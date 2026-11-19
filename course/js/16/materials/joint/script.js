// ═══════════════════════════════════════════════════════════════
//  JavaScript #16 · Практика вместе · ТЗ: корзина кофейни
//
//  Страница уже свёрстана (index.html + style.css) — не трогаем.
//  В классе пишет преподаватель, вы подсказываете: какое событие,
//  на каком элементе. Проходите сами — пишите код под каждым шагом.
//  «Как:» — заготовка: вместо ___ впишите своё.
//  «Действие» — что нажать или ввести на странице для проверки.
//  После шага: Ctrl+S → F5 → Действие → сверить консоль.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · КНОПКИ (повторяем урок 14) ─────────────────────────
// Что: найти все кнопки .buy (const buyButtons). Вывести количество.
// Зачем: сначала находим кнопки — потом будем вешать на них обработчики.
// Как: const buyButtons = document.querySelectorAll("___");
//      console.log(buyButtons.___);
// Проверка: 3



// ── ШАГ 2 · ТЕМА (новое: addEventListener) ─────────────────────
// Что: по клику на #theme переключать у document.body класс dark
//      и выводить, есть ли теперь этот класс (contains).
// Действие: нажмите «Тема» один раз.
// Зачем: функция выполнится не сейчас, а при каждом клике по кнопке.
// Как: const theme = document.querySelector("#theme");
//      theme.addEventListener("___", () => {
//        document.body.classList.___("dark");
//        console.log(document.body.classList.contains("dark"));
//      });
// Проверка: true



// ── ШАГ 3 · КУПИТЬ (новое: forEach + event.target) ─────────────
// Что: let count = 0 и let total = 0 — СНАРУЖИ обработчика.
//      Каждой кнопке .buy — обработчик клика с параметром event:
//        count + 1, total + цена из event.target.dataset.price,
//        записать count в #count и total в #total,
//        вывести: название → count шт., total сом.
// Действие: нажмите «Купить» у Чая, потом у Кофе.
// Зачем: одна функция на все кнопки — event.target скажет, какую нажали.
// Как: let count = 0;
//      let total = 0;
//      buyButtons.forEach((button) => {
//        button.addEventListener("click", (___) => {
//          count++;
//          total += Number(event.___.dataset.price);
//          document.querySelector("#count").textContent = count;
//          document.querySelector("#total").textContent = total;
//          console.log(event.target.dataset.name + " → " + count + " шт., " + total + " сом");
//        });
//      });
// Проверка: Чай → 1 шт., 180 сом
//           Кофе → 2 шт., 430 сом



// ── ШАГ 4 · КНОПКА «КУПЛЕНО» (урок 15: атрибуты) ───────────────
// Что: в обработчик из шага 3 добавить: текст нажатой кнопки —
//      "✓ В корзине", кнопку выключить (disabled).
// Зачем: event.target — та самая кнопка: меняем только её (урок 15).
// Как: в обработчик шага 3, после console.log:
//      event.target.textContent = "✓ В корзине";
//      event.target.___ = true;
// Страница: нажатые кнопки зелёные и больше не нажимаются.



// ── ШАГ 5 · ОЧИСТИТЬ ───────────────────────────────────────────
// Что: по клику на #clear: count и total — в 0, обновить #count
//      и #total, всем кнопкам .buy вернуть текст "Купить"
//      и включить их. Вывести "Корзина пуста".
// Действие: нажмите «Очистить корзину».
// Зачем: состояние (count, total) и страница меняются вместе — иначе цифры разойдутся.
// Как: document.querySelector("#clear").addEventListener("click", () => {
//        count = ___;
//        total = 0;
//        document.querySelector("#count").textContent = count;
//        document.querySelector("#total").textContent = total;
//        buyButtons.forEach((b) => {
//          b.textContent = "Купить";
//          b.disabled = ___;
//        });
//        console.log("Корзина пуста");
//      });
// Проверка: Корзина пуста



// ── ШАГ 6 · НАВЕДЕНИЕ (новое: mouseenter / mouseleave) ─────────
// Что: каждой .card: при mouseenter добавлять класс hover,
//      при mouseleave — убирать.
// Зачем: "mouseenter" — мышь зашла, "mouseleave" — ушла; вместе — подсветка.
// Как: document.querySelectorAll(".card").forEach((card) => {
//        card.addEventListener("___", () => card.classList.add("hover"));
//        card.addEventListener("___", () => card.classList.remove("hover"));
//      });
// Страница: карточка приподнимается под мышкой.



// ── ШАГ 7 · ПРОМОКОД (новое: событие input) ────────────────────
// Что: на #promo событие input: если значение равно "COFFEE" —
//      вывести "Промокод принят".
// Действие: введите COFFEE в поле.
// Зачем: "input" срабатывает на каждую букву — промокод примем, как только допечатают.
// Как: const promo = document.querySelector("#promo");
//      promo.addEventListener("___", () => {
//        if (promo.___ === "COFFEE") {
//          console.log("Промокод принят");
//        }
//      });
// Проверка: Промокод принят



// ── ШАГ 8 · ENTER (новое: keydown) ─────────────────────────────
// Что: на #promo событие keydown: если нажата клавиша "Enter" —
//      вывести "Применяем: " и значение поля.
// Действие: нажмите Enter в поле промокода.
// Зачем: event.key говорит, какую клавишу нажали.
// Как: promo.addEventListener("___", (event) => {
//        if (event.___ === "Enter") {
//          console.log("Применяем: " + promo.value);
//        }
//      });
// Проверка: Применяем: COFFEE
