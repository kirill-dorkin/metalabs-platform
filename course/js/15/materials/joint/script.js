// ═══════════════════════════════════════════════════════════════
//  JavaScript #15 · Практика вместе · ТЗ: распродажа на витрине
//
//  Страница уже свёрстана (index.html + style.css) — не трогаем.
//  Каждый делает сам: пишите код под каждым шагом. Перед шагом решите,
//  чем менять: текстом, классом или атрибутом.
//  «Как:» — заготовка: вместо ___ впишите своё.
//  После шага смотрим И на страницу, И в консоль (F12 → Console).
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЗАГОЛОВОК (новое: запись textContent) ──────────────
// Что: найти h1 (урок 14) и записать в него «Распродажа «Утро»».
//      Вывести новый текст заголовка.
// Страница: заголовок поменялся.
// Зачем: запись в textContent меняет страницу сразу, без перезагрузки.
// Как: const title = document.querySelector("h1");
//      title.___ = "Распродажа «Утро»";
//      console.log(title.textContent);
// Проверка: Распродажа «Утро»



// ── ШАГ 2 · КОРЗИНА ─────────────────────────────────────────────
// Что: в #count записать число 2. Вывести текст счётчика
//      и typeof этого текста.
// Зачем: что бы мы ни записали, в DOM это станет строкой.
// Как: const count = document.querySelector("#count");
//      count.textContent = ___;
//      console.log(count.textContent, ___ count.textContent);
// Проверка: 2 string



// ── ШАГ 3 · ХИТ ПРОДАЖ (новое: classList.add) ──────────────────
// Что: найти все карточки (const cards). Второй карточке (Кофе)
//      добавить класс hit. Вывести её className.
// Зачем: оформление описано в CSS — JavaScript только добавляет класс.
// Как: const cards = document.querySelectorAll(".card");
//      cards[___].classList.add("hit");
//      console.log(cards[1].className);
// Проверка: card hit



// ── ШАГ 4 · СНЯТЬ СКИДКУ (новое: classList.remove) ─────────────
// Что: найти ПЕРВУЮ карточку с классом sale и убрать у неё sale.
//      Вывести её className и сколько карточек со скидкой осталось.
// Зачем: remove убирает один класс, остальные остаются.
// Как: const saleCard = document.querySelector(".card.sale");
//      saleCard.classList.___("sale");
//      console.log(saleCard.className, document.querySelectorAll(".sale").___);
// Проверка: card 1



// ── ШАГ 5 · ПЕРЕКЛЮЧАТЕЛЬ (новое: toggle) ──────────────────────
// Что: последней карточке (Круассан) переключить класс sold.
//      Вывести, что вернул toggle, и className карточки.
// Зачем: toggle — переключатель: вернёт true, если класс теперь есть.
// Как: const last = cards[3];
//      console.log(last.classList.___("sold"), last.className);
// Проверка: true card sale sold



// ── ШАГ 6 · НЕТ В НАЛИЧИИ (новое: атрибуты) ────────────────────
// Что: найти кнопку внутри последней карточки
//      (cards[3].querySelector("button")).
//      Текст — "Нет в наличии", выключить её (disabled).
//      Вывести значение disabled.
// Зачем: кнопку, которую нельзя нажать, выключают свойством disabled.
// Как: const btn = cards[3].querySelector("button");
//      btn.textContent = "Нет в наличии";
//      btn.___ = true;
//      console.log(btn.disabled);
// Проверка: true



// ── ШАГ 7 · СКИДКА 20% ВСЕМ (новое: dataset + урок 12: forEach) ─
// Что: для каждой карточки взять цену из data-price, умножить
//      на 0.8 и записать в её .price (ищем ВНУТРИ карточки).
//      Новую цену каждой карточки вывести в консоль.
// Зачем: цена хранится в data-price; ищем .price ВНУТРИ каждой карточки.
// Как: cards.forEach((card) => {
//        const price = Number(card.dataset.___);
//        card.querySelector(".price").textContent = price * 0.8;
//        console.log(card.querySelector(".price").textContent);
//      });
// Проверка: 144
//           200
//           176
//           96



// ── ШАГ 8 · БАННЕР (новое: innerHTML) ──────────────────────────
// Что: в #banner вставить разметку "<b>−20%</b> на всё до воскресенья".
//      Вывести textContent баннера.
// Зачем: innerHTML разбирает строку как HTML — <b> станет жирным.
// Как: const banner = document.querySelector("#banner");
//      banner.___ = "<b>−20%</b> на всё до воскресенья";
//      console.log(banner.textContent);
// Проверка: −20% на всё до воскресенья



// ── БОНУС · ЦВЕТ ЗАГОЛОВКА (новое: style) ──────────────────────
// Что: покрасить заголовок в tomato через style и вывести style.color.
// Проверка: tomato
