# Марафон MetaLabs · Блок 1 · Сайт кофейни Zerno

За 6 часов вы с нуля сверстаете сайт кофейни **Zerno** из двух страниц: главная (первый экран, «Почему мы», меню, отзывы, контакты) и «Кофе-школа» с формой записи. Сайт работает на телефоне, лежит на GitHub и открывается по ссылке — её можно ставить в портфолио.

**Zerno — сквозной проект курса.** В блоке 2 вы оживите этот сайт на JavaScript (корзина, заказ в Telegram), в блоке 3 сделаете кабинет бариста на React, в блоке 4 — свой сервер на NestJS. К выпуску у вас будет один большой продукт, а не пять учебных заготовок.

**Правила марафона**

- Работаем по этапам. После каждого этапа — сверка с фото и коммит.
- Отстали? Ничего страшного: у преподавателя есть архив «как должно быть после этапа N» — берёте его и идёте дальше со всеми.
- Код пишем сами. Здесь только задания: что сделать, зачем и как проверить. Классы называем **как в задании** — на них опираются следующие этапы и следующий блок.
- Готовое не трогаем: картинки в `assets/img`, шрифты и `:root` с цветами в `css/style.css`.

---

## Этап 0 · Старт (0:00–0:15)

**Что:**

1. Распакуйте архив, откройте папку `zerno-site-start` в VS Code.
2. Откройте `index.html` через **Live Server** (правый клик → Open with Live Server). Пока страница пустая — так и должно быть.
3. В терминале VS Code: `git init`, затем `git add .` и `git commit -m "Старт марафона"` (урок 14).
4. Посмотрите `css/style.css`: в `:root` уже есть цвета (`--espresso`, `--caramel`, `--cream`…), радиус и тень. Пишем стили только через них: `color: var(--roast)`.

**Проверка:** `git log --oneline` показывает один коммит. В браузере — пустая кремовая страница без ошибок в консоли (F12).

---

## Этап 1 · Шапка и первый экран (0:15–1:15)

![Этап 1](photos/stage-1-desktop.png)

### 1.1 Основа · *повторяем: Box Model (урок 7), классы (6)*

**Что:** в `css/style.css` под `:root`:

- `*, *::before, *::after` — `box-sizing: border-box`;
- `body`: без отступов, шрифт `var(--font-body)`, цвет `var(--espresso)`, фон `var(--cream)`, `line-height: 1.5`;
- `html { scroll-behavior: smooth }` — клики по ссылкам `#menu` прокручивают плавно;
- `img`: `display: block`, `max-width: 100%`, `height: auto`; `a` — `color: inherit`;
- `.container`: `width: min(1180px, 100% - 40px)` и `margin-inline: auto`;
- `.button` — тёмная «таблетка»: `inline-flex`, отступы `14px 26px`, рамка 2px, `border-radius: 999px`, без подчёркивания, `transition`. При наведении — `transform: translateY(-2px)` и тень `var(--shadow)`;
- `.button--ghost` — прозрачная с тёмной рамкой, при наведении заливается; `.button--small` — отступы `9px 18px`, шрифт 15px.

**Зачем:** один раз задали правила — дальше вся страница выглядит одинаково, а кнопки любого вида собираются из `.button` + модификатор.

### 1.2 Шапка · *повторяем: семантика (4), Flexbox (9), position (11)*

**Что:** в `<body>` перед `<main>`: `header.header` → `div.container.header__inner`:

- логотип — ссылка `a.logo` на `index.html`: `img.logo__icon` (`assets/img/logo.svg`, `alt=""`) и `span.logo__text` «Zerno»;
- `nav.nav` с `aria-label="Главное меню"` — четыре `a.nav__link`: «Меню» `#menu`, «О нас» `#about`, «Кофе-школа» `school.html`, «Контакты» `#contacts`;
- кнопка-ссылка `a.button.button--small` «Позвонить» на `tel:+996700123456`.

**CSS:** шапка прилипает (`position: sticky; top: 0; z-index: 10`), фон `rgba(247, 241, 232, 0.85)` + `backdrop-filter: blur(12px)`, линия снизу. `.header__inner` — flex, по центру, высота 72px, `gap: 32px`. **Меню отодвигает кнопку вправо:** `margin-right: auto` у `.nav`. Логотип — flex с `gap: 10px`, текст — `var(--font-head)` 22px. Ссылки меню — жирные, цвет `var(--roast)`, без подчёркивания, при наведении `var(--caramel-dark)`.

### 1.3 Первый экран · *повторяем: Grid (10), clamp, анимации (12)*

**Что:** в `<main>`: `section.hero` → `div.container.hero__inner`, внутри слева `div.hero__text`, справа `img.hero__art` (`assets/img/hero.svg`, `alt="Чашка кофе и круассан"`, `width="640" height="560"`).

В `.hero__text`:
- `p.hero__badge` «☕ Кофейня в центре Бишкека»;
- `h1.hero__title` «Кофе, ради которого» + `span.hero__accent` «просыпаются»;
- `p.hero__lead` — «Обжариваем зерно сами каждую неделю, печём десерты утром и учим варить кофе дома.»;
- `div.hero__actions` — `a.button` «Смотреть меню» (`#menu`) и `a.button.button--ghost` «Кофе-школа» (`school.html`);
- `ul.hero__facts` — три пункта: `<b>8 сортов</b> зерна своей обжарки`, `<b>4.9 ★</b> в 2ГИС`, `<b>с 8:00</b> каждый день`.

**CSS:** `.hero` — отступы `56px 0 72px`. `.hero__inner` — grid в две колонки `1.1fr 1fr`, по центру по вертикали, `gap: 48px`. Бейдж — белая «таблетка» с рамкой `var(--line)`. Заголовок — `font: 700 clamp(36px, 5.6vw, 66px) / 1.05 var(--font-head)`, `.hero__accent` — с новой строки (`display: block`), карамельный. Факты — flex без маркеров, `<b>` — блоком, шрифт заголовков 22px. Картинка «парит»: `@keyframes float` — на 50% `translateY(-12px)`, `animation: float 6s ease-in-out infinite`.

**Проверка:** сравните с фото. Шапка при прокрутке остаётся сверху. Кнопки приподнимаются при наведении. Сожмите окно до 1000px — заголовок уменьшается сам (это `clamp`).

**Коммит:** «Этап 1: шапка и первый экран».

---

## Этап 2 · «Почему мы» и меню (1:15–2:20)

| «Почему мы» | Меню |
| --- | --- |
| ![](photos/stage-2-about-desktop.png) | ![](photos/stage-2-menu-desktop.png) |

### 2.1 Общие стили секций

**Что:** `.section` — отступы `80px 0`; `.section--paper` — фон `var(--paper)` (секции чередуют фон). `.section-title` — `font: 700 clamp(28px, 4vw, 40px) / 1.1 var(--font-head)`, без отступов. `.section-lead` — серый (`var(--muted)`), `max-width: 460px`. `.section-head` — flex: заголовок слева, подпись справа (`justify-content: space-between`, `align-items: end`, `flex-wrap: wrap`).

### 2.2 «Почему к нам возвращаются» · *повторяем: списки (3), Grid (10)*

**Что:** `section.section#about` → `.container` → `h2.section-title` и `ul.features` с тремя `li.feature`: `span.feature__icon` (эмодзи 🔥 🥐 💻), `h3.feature__title`, `p.feature__text`. Тексты — «Своя обжарка», «Выпечка утром», «Можно работать» (придумайте по одному предложению или возьмите с фото).

**CSS:** `.features` — grid в 3 равные колонки (`repeat(3, 1fr)`), `gap: 24px`, без маркеров и отступов списка. `.feature` — белая карточка с рамкой и `border-radius: var(--radius)`. Иконка — квадрат 56×56, `display: grid; place-items: center`, фон `var(--cream)`, `border-radius: 16px`.

### 2.3 Меню · *повторяем: Grid auto-fill (10), position (11), :hover*

**Что:** `section.section.section--paper#menu` → `.container` → `div.section-head` (`h2` «Меню» + `p.section-lead` «Любой напиток — на овсяном или кокосовом молоке без доплаты.») и `ul.menu` с **шестью** `li.card`:

```html
<li class="card">
  <span class="card__badge">Хит</span>            <!-- только у двух карточек -->
  <img class="card__image" src="assets/img/cappuccino.svg" alt="Капучино">
  <h3 class="card__title">Капучино</h3>
  <p class="card__text">Эспрессо и бархатная молочная пена. Классика утра.</p>
  <p class="card__price">190 сом <span class="card__size">300 мл</span></p>
</li>
```

Товары: Эспрессо 120 / 30 мл · Капучино 190 / 300 мл («Хит») · Флэт уайт 210 / 200 мл · Раф ванильный 230 / 300 мл (`card__badge card__badge--new` «Новинка») · Матча-латте 260 / 350 мл · Круассан 150 / 1 шт. Картинки — в `assets/img`.

**CSS:**
- `.menu` — `grid-template-columns: repeat(auto-fill, minmax(250px, 1fr))`. **Сожмите окно** — колонок становится меньше сами, без `@media`;
- `.card` — `position: relative`, flex-колонка, фон `var(--cream)`, при наведении поднимается на 6px и даёт тень;
- `.card__badge` — `position: absolute` в левом верхнем углу карточки, карамельная «таблетка»; `--new` — зелёная (`var(--green)`);
- `.card__image` — ширина 150px по центру; при наведении на **карточку** картинка поворачивается: `.card:hover .card__image { transform: rotate(-6deg) scale(1.05) }`;
- `.card__text` — `flex-grow: 1`: цены всех карточек встают на одну линию, даже если текст разной длины.

**Проверка:** сверьте с фото. Бейджи не «уехали» за пределы карточек (если уехали — забыли `position: relative` у `.card`). Цены в ряду — на одной высоте.

**Коммит:** «Этап 2: о нас и меню».

---

## ☕ Перерыв (2:20–2:35)

---

## Этап 3 · Отзывы, контакты, подвал (2:35–3:25)

| Отзывы | Контакты и подвал |
| --- | --- |
| ![](photos/stage-3-reviews-desktop.png) | ![](photos/stage-3-contacts-desktop.png) |

### 3.1 Отзывы · *повторяем: семантика цитат, ::before*

**Что:** `section.section#reviews` → `.container` → `h2.section-title` «Что говорят гости» и `div.reviews` с тремя `figure.review`:

```html
<figure class="review">
  <blockquote class="review__text">Лучший флэт уайт в городе…</blockquote>
  <figcaption class="review__author"><span class="review__avatar">А</span> Айпери, дизайнер</figcaption>
</figure>
```

**CSS:** `.reviews` — grid в 3 колонки. `.review` — белая карточка, flex-колонка, `justify-content: space-between` (автор всегда внизу), `margin: 0` (у `figure` есть отступы по умолчанию). Большая карамельная кавычка — через `.review__text::before { content: "“"; position: absolute; … }` (у `.review__text` — `position: relative` и `padding-top: 28px`). Аватар — круг 40×40 (`border-radius: 50%`), буква по центру.

### 3.2 Контакты · *повторяем: address, table (13), position*

**Что:** `section.section.section--paper#contacts` → `div.container.contacts`:

- слева `div.contacts__info`: `h2` «Как нас найти», `address.contacts__address` (адрес, ссылка `tel:`, ссылка на Telegram с `target="_blank" rel="noopener"`), `table.hours` с `caption` «Часы работы» и двумя строками: `<th scope="row">Пн–Пт</th><td>8:00–22:00</td>`, `Сб–Вс` — `9:00–23:00`;
- справа `div.map` с `role="img"` и `aria-label` — нарисованная схема: два `span.map__street` (`--h` «ул. Киевская» и `--v` «ул. Советская») и `span.map__pin` «Zerno».

**CSS:** `.contacts` — grid `1fr 1.2fr`. `address` по умолчанию курсивом — `font-style: normal`. Таблица — `border-collapse: collapse`, линии между строками. **Карта:** `.map` — `position: relative`, высота 340px, `overflow: hidden`, фон `#efe6d8`. Улицы — `position: absolute` белыми полосами: горизонтальная на `top: 55%` на всю ширину, вертикальная на `left: 38%` на всю высоту (`writing-mode: vertical-rl` — текст сверху вниз). Метка — тёмная «капля» над перекрёстком.

### 3.3 Подвал

**Что:** после `</main>`: `footer.footer` → `div.container.footer__inner`: такой же логотип и `p.footer__text` «© 2026 Zerno · Сайт сделал(а) **Ваше Имя** на марафоне MetaLabs» — впишите **своё** имя.

**CSS:** тёмный фон `var(--espresso)`, светлый текст; flex, логотип слева, текст справа. Иконке логотипа в подвале — карамельный ободок (`box-shadow: 0 0 0 2px var(--caramel)`, `border-radius: 50%`), иначе тёмный круг сольётся с фоном.

**Проверка:** клик по «Контакты» в шапке плавно прокручивает к контактам (это `scroll-behavior` из этапа 1). Ссылка Telegram открывается в новой вкладке.

**Коммит:** «Этап 3: отзывы, контакты, подвал».

---

## Этап 4 · Вторая страница: кофе-школа и форма (3:25–4:30)

| Страница | Форма с ошибками | Спасибо |
| --- | --- | --- |
| ![](photos/stage-4-school-desktop.png) | ![](photos/stage-4-form-errors-desktop.png) | ![](photos/stage-4-thanks-desktop.png) |

### 4.1 Каркас страницы · *повторяем: структура документа (2), пути (4)*

**Что:** создайте `school.html`: скопируйте `<head>` с главной (поменяйте `<title>` и `description`), шапку и подвал. В шапке ссылки ведут на главную: `index.html#menu`, `index.html#about`, `index.html#contacts`. У ссылки «Кофе-школа» — класс `nav__link--active` и `aria-current="page"` (тёмный цвет и карамельное подчёркивание `text-decoration: underline 2px var(--caramel)`, `text-underline-offset: 6px`).

**Зачем:** у многостраничного сайта шапка одинаковая, а активный пункт показывает, где вы. Повторяющийся HTML — это неудобно; в блоке 3 React решит это компонентами.

### 4.2 Шапка страницы и курсы

**Что:** `section.page-head`: тот же `p.hero__badge` «🎓 Кофе-школа», `h1.page-head__title` «Научим варить кофе, как в кофейне», `p.hero__lead`. Затем `section.section` → `h2` «Курсы» и `ul.courses` с тремя `li.course`: `h3.course__title`, `p.course__meta` («2 занятия · 4 часа»), `ul.course__list` из трёх пунктов, `p.course__price`. Средний курс — `course course--main` (тёмный) и бейдж `span.card__badge` «Популярный».

**CSS:** `.courses` — grid в 3 колонки. `.course` — flex-колонка, `.course__list` — `flex-grow: 1` (цены на одной линии — тот же приём, что в меню). У `.course--main` — фон `var(--espresso)`, светлый текст. Бейдж у курса сидит **на верхней рамке**: `.course .card__badge { top: -14px; left: 28px }`.

### 4.3 Форма записи · *повторяем: формы (13)*

**Что:** `section.section.section--paper#signup` → `div.container.signup` в две колонки: слева `h2` «Запись на курс», `p.section-lead` и `table.schedule` (`caption`, `thead` с `th scope="col"`: Курс · Старт · Время, три строки в `tbody`); справа `form.form` с `action="thanks.html" method="get"`:

| Поле | Разметка | Правила |
| --- | --- | --- |
| Имя | `input type="text" name="name"` | `required minlength="2" autocomplete="given-name"` |
| Телефон | `input type="tel" name="phone"` | `required pattern="[+0-9 ()-]{9,}" autocomplete="tel"` |
| Курс | `select name="course"`, первая опция `value=""` «Выберите курс» | `required` |
| Удобное время | `fieldset` + `legend`, три `input type="radio" name="time"` | первая — `checked` |
| Комментарий | `textarea name="comment" rows="3"` | — |
| Согласие | `input type="checkbox" name="agree"` | `required` |

Каждое поле — `label.field` → `span.field__label` + `.field__input` (клик по подписи ставит курсор в поле). Кнопка — `button.button.button--wide type="submit"` «Записаться».

**CSS:** `.form` — grid с `gap: 18px`, кремовая карточка. `.field__input` — ширина 100%, рамка 2px `var(--line)`, `border-radius: 14px`. Поля формы **не наследуют** шрифт страницы — задайте его явно: `font: 500 16px var(--font-body)`. Фокус — карамельная рамка. **Ошибка — красная рамка после попытки отправить:** `.field__input:user-invalid { border-color: var(--red) }` (а не `:invalid` — тот красит пустые поля сразу при открытии). Радио и чекбокс — `accent-color: var(--caramel)`.

### 4.4 Страница «Спасибо»

**Что:** `thanks.html` — без шапки: `body.thanks` → `main.thanks__card` с картинкой капучино, `h1` «Заявка принята!», текстом и кнопкой «На главную». **CSS:** `.thanks` — `display: grid; place-items: center; min-height: 100vh` — карточка ровно по центру экрана.

**Проверка:**
1. Нажмите «Записаться» с пустой формой — браузер не отправит её, поля подсветятся красным, появится подсказка у первого пустого поля.
2. Телефон `123` — ошибка формата. Телефон `+996 700 123 456` — проходит.
3. Заполните всё → открывается `thanks.html`, а в адресной строке видны ваши данные `?name=…&phone=…` — так работает `method="get"`. (Настоящую отправку на сервер сделаем в блоке 2.)

**Коммит:** «Этап 4: кофе-школа и форма записи».

---

## Этап 5 · Адаптив и анимации (4:30–5:20)

| Телефон: первый экран | Телефон: меню | Телефон: форма |
| --- | --- | --- |
| ![](photos/stage-5-mobile.png) | ![](photos/stage-5-menu-mobile.png) | ![](photos/stage-5-school-mobile.png) |

Включите в DevTools режим телефона (`Ctrl+Shift+M` / `Cmd+Shift+M`), ширина **390px**. Сейчас всё в три колонки и вылезает за край — чиним.

### 5.1 Планшет до 900px · *повторяем: @media (12)*

**Что:** в **конце** `style.css` — `@media (max-width: 900px)`:

- `.hero__inner`, `.contacts`, `.signup` — одна колонка: `grid-template-columns: minmax(0, 1fr)`;
- `.features`, `.reviews`, `.courses` — тоже одна колонка;
- `.hero__art` — `width: min(420px, 100%)` и по центру;
- `.section` — отступы поменьше: `56px 0`.

**Зачем `minmax(0, 1fr)`, а не `1fr`:** у `1fr` минимальная ширина — «по содержимому». Картинка с `width="640"` растянет колонку шире телефона, и появится горизонтальная прокрутка. `minmax(0, 1fr)` разрешает колонке сжиматься.

### 5.2 Телефон до 600px

**Что:** `@media (max-width: 600px)`:

- шапка в две строки: `.header__inner` — `flex-wrap: wrap`, `height: auto`; у `.logo` — `margin-right: auto` (кнопка «Позвонить» остаётся справа); `.nav` — `order: 3; width: 100%` — уезжает на вторую строку, `overflow-x: auto; white-space: nowrap` — если пунктов станет больше, их можно листать пальцем;
- кнопки первого экрана — на всю ширину строки: `.hero__actions .button { flex: 1 1 auto }`;
- подвал — колонкой по центру; карта — пониже (260px); у формы — отступ поменьше.

### 5.3 Появление первого экрана · *повторяем: анимации (12)*

**Что:** элементы `.hero__text` появляются снизу по очереди:

```css
.hero__text > * { animation: rise 0.6s both; }
.hero__text > :nth-child(2) { animation-delay: 0.1s; }
/* … 3-й — 0.2s, с 4-го — 0.3s */
@keyframes rise { from { opacity: 0; transform: translateY(16px); } }
```

И уважение к настройкам человека: внутри `@media (prefers-reduced-motion: reduce)` отключите анимации и переходы всем элементам.

**Проверка:**
- 390px: **нет горизонтальной прокрутки** ни на одной странице (проведите пальцем/тачпадом вбок). Если есть — в DevTools ищите элемент, который шире экрана.
- 768px (планшет) и 1280px — всё на месте.
- Обновите страницу — первый экран «выезжает» по очереди.

**Коммит:** «Этап 5: адаптив и анимации».

---

## Этап 6 · GitHub, ветка, Pull Request, Pages (5:20–6:00)

![Этап 6](photos/stage-6-promo-desktop.png)

### 6.1 Репозиторий · *повторяем: GitHub (15)*

1. На GitHub — новый **публичный** репозиторий `zerno-site` (без README).
2. `git remote add origin https://github.com/<ваш-ник>/zerno-site.git` и `git push -u origin main`.

### 6.2 Акция — через ветку и Pull Request · *повторяем: работа в команде (16)*

Так работают в команде: в `main` — только проверенное, новое — в ветке.

1. `git switch -c feature/promo`
2. В `index.html` в начале `<main>` — полоса акции:
   ```html
   <aside class="promo">
     <div class="container promo__inner">
       <span class="promo__tag">Акция</span>
       <p class="promo__text">По будням до 10:00 второй капучино — за полцены</p>
     </div>
   </aside>
   ```
   CSS: карамельный фон, flex по центру, `.promo__tag` — тёмная «таблетка» заглавными буквами.
3. `git add .`, `git commit -m "Акция дня"`, `git push -u origin feature/promo`.
4. На GitHub: **Compare & pull request** → заголовок «Акция дня», в описании — что сделано и скриншот → **Create pull request**. Если работаете в паре — пусть сосед посмотрит изменения во вкладке **Files changed** и оставит комментарий.
5. **Merge pull request** → затем у себя: `git switch main` и `git pull`.

### 6.3 Публикация · *повторяем: GitHub Pages (15)*

Settings → Pages → Source: **Deploy from a branch**, ветка `main`, папка `/ (root)` → Save. Через минуту сайт откроется по адресу `https://<ваш-ник>.github.io/zerno-site/`. Откройте его **с телефона**.

### 6.4 README

`README.md` уже лежит в проекте — это шаблон. Вставьте **свою** ссылку и скриншот (`screenshot.png` в корне проекта). Закоммитьте и отправьте: `git push`.

**Своя тема** (если осталось время или дома): поменяйте название, цвета в `:root`, тексты и картинки — цветочный, пекарня, барбершоп. Структура и классы остаются — в блоке 2 они понадобятся.

---

## Чек-лист готового проекта

- [ ] Шапка прилипает, активный пункт меню на странице кофе-школы
- [ ] Первый экран, «Почему мы», 6 карточек меню, отзывы, контакты с картой, подвал с вашим именем
- [ ] Карточки и кнопки оживают при наведении, картинка «парит», первый экран появляется анимацией
- [ ] Форма не отправляется пустой, телефон проверяется по шаблону, после отправки — страница «Спасибо»
- [ ] На телефоне 390px всё помещается, нет горизонтальной прокрутки
- [ ] Минимум 7 коммитов, акция пришла в `main` через Pull Request
- [ ] Сайт открывается по ссылке GitHub Pages
- [ ] README со ссылкой и скриншотом
