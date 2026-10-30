// Навыки — мелкие, конкретные умения внутри уроков. По ним видно, что именно проседает.
// advice — что повторить с учеником / группой.
export const SKILLS = {
  // Урок 1
  'tag-element': { topic: 't01', title: 'Тег и элемент', advice: 'Разобрать на примере: тег — метка <p>, элемент — вся конструкция с содержимым.' },
  'nesting': { topic: 't01', title: 'Вложенность и порядок закрытия тегов', advice: 'Правило «последним открыл — первым закрыл», упражнение на расстановку закрывающих тегов.' },
  'void-elements': { topic: 't01', title: 'Парные и одиночные элементы', advice: 'Повторить одиночные теги: img, br, meta, link, input.' },
  'tools': { topic: 't01', title: 'Отступы, редактор кода и IDE', advice: 'Отступы — для человека, а не для браузера; чем IDE шире редактора.' },
  // Урок 2
  'doc-skeleton': { topic: 't02', title: 'Каркас документа: doctype, html, head, body', advice: 'Написать каркас страницы по памяти; видимое содержимое — только в body.' },
  'head-content': { topic: 't02', title: 'Что лежит в head', advice: 'title, meta charset и link — в head; h1, img, footer — в body.' },
  'attributes': { topic: 't02', title: 'Атрибуты: имя и значение', advice: 'Разобрать запись имя="значение" на img и a.' },
  // Урок 3
  'headings-text': { topic: 't03', title: 'Заголовки h1–h6 и абзацы', advice: 'h1–h6 — уровни по смыслу, один h1 на страницу; размер задаёт CSS.' },
  'links': { topic: 't03', title: 'Ссылки: href и target', advice: 'href — куда, target="_blank" — открыть в новой вкладке.' },
  'images': { topic: 't03', title: 'Картинки: src и alt', advice: 'src — путь к файлу, alt — описание, без src картинки нет.' },
  'lists': { topic: 't03', title: 'Списки ul / ol / li', advice: 'ul — маркированный, ol — нумерованный, li — пункт внутри списка.' },
  // Урок 4
  'semantics': { topic: 't04', title: 'Семантика: header, nav, main, section, footer', advice: 'Разметить готовую страницу семантическими тегами и объяснить выбор каждого.' },
  'div-container': { topic: 't04', title: 'div — нейтральный контейнер', advice: 'div группирует, но не объясняет смысл; если смысл есть — семантический тег.' },
  'paths': { topic: 't04', title: 'Относительные пути', advice: 'Путь считается от текущего файла: catalog.html, images/photo.jpg.' },
  // Урок 5
  'css-connect': { topic: 't05', title: 'Подключение CSS', advice: '<link rel="stylesheet" href="styles.css"> внутри head.' },
  'css-rule': { topic: 't05', title: 'Строение CSS-правила', advice: 'Селектор { свойство: значение; } — разобрать по частям.' },
  'text-props': { topic: 't05', title: 'Текстовые свойства', advice: 'color, font-size, font-weight, text-decoration — написать руками на карточке.' },
  'cascade-basic': { topic: 't05', title: 'Каскад: порядок правил и style', advice: 'При равной силе побеждает правило ниже; атрибут style сильнее файла.' },
  'span-inline': { topic: 't05', title: 'span для фрагмента строки', advice: 'span выделяет кусок текста внутри строки, div — группу блоков.' },
  // Урок 6
  'class-syntax': { topic: 't06', title: 'Классы: запись в HTML и CSS', advice: 'В HTML class="price" без точки, в CSS .price; несколько классов через пробел.' },
  'specificity': { topic: 't06', title: 'Приоритет селекторов', advice: 'тег < класс < id; порядок важен только при равной силе.' },
  'inheritance': { topic: 't06', title: 'Наследование', advice: 'Текстовые свойства наследуются, отступы и рамки — нет.' },
  'css-debug': { topic: 't06', title: 'Почему CSS не применился', advice: 'Чек-лист: файл подключён → имя класса совпадает → нет правила ниже/сильнее.' },
  'descendant-selectors': { topic: 't06', title: 'Селекторы потомков', advice: 'Запись .menu a — ссылки внутри .menu.' },
  // Урок 7
  'padding-margin': { topic: 't07', title: 'padding и margin', advice: 'padding — место внутри, margin — снаружи; показать на двух карточках.' },
  'shorthand-sides': { topic: 't07', title: 'Сокращённые отступы (1–4 значения)', advice: 'Читаем по часовой: верх, право, низ, лево; два значения — вертикаль/горизонталь.' },
  'border': { topic: 't07', title: 'Рамка и скругление', advice: 'border: толщина стиль цвет — без стиля рамки нет; border-radius.' },
  'box-sizing': { topic: 't07', title: 'Подсчёт ширины: content-box и border-box', advice: 'Посчитать реальную ширину карточки с padding и border, затем включить border-box.' },
  'sizes': { topic: 't07', title: 'Ширина элемента', advice: 'width в px и %, почему height лучше не фиксировать.' },
  // Урок 8
  'display-types': { topic: 't08', title: 'block, inline, inline-block', advice: 'Сравнить поведение одного элемента с разным display; у inline width не работает.' },
  'display-none': { topic: 't08', title: 'display: none', advice: 'Элемент убирается из раскладки, в отличие от visibility: hidden.' },
  // Урок 9
  'flex-container': { topic: 't09', title: 'display: flex ставится родителю', advice: 'Найти общего родителя элементов и включить flex именно ему.' },
  'flex-axes': { topic: 't09', title: 'Оси: justify-content и align-items', advice: 'Сначала найти главную ось; justify — вдоль неё, align — поперёк.' },
  'flex-direction': { topic: 't09', title: 'flex-direction: column', advice: 'При column главная ось вертикальная — элементы сверху вниз.' },
  'flex-wrap-gap': { topic: 't09', title: 'Перенос и gap', advice: 'flex-wrap: wrap для переноса, gap вместо margin между детьми.' },
  'flex-grow': { topic: 't09', title: 'flex-grow и flex: 1', advice: 'Посчитать доли свободного места на примере 1 : 2 : 0.' },
  // Урок 10
  'grid-basics': { topic: 't10', title: 'Grid: колонки, fr, repeat, gap', advice: 'Собрать сетку repeat(3, 1fr) с gap; посчитать fr после фиксированных колонок.' },
  'grid-span': { topic: 't10', title: 'grid-column: span', advice: 'Широкая карточка на 2 колонки через grid-column: span 2.' },
  'grid-vs-flex': { topic: 't10', title: 'Выбор: Grid или Flexbox', advice: 'Grid — общая сетка строк и колонок, Flexbox — одна ось.' },
  'margin-auto': { topic: 't10', title: 'margin: auto для прижатия', advice: 'margin-left: auto — вправо в строке, margin-top: auto — вниз в колонке.' },
  // Урок 11
  'position-values': { topic: 't11', title: 'Значения position', advice: 'static, relative, absolute, fixed, sticky — что с потоком и от чего считаются top/left.' },
  'position-badge': { topic: 't11', title: 'relative + absolute', advice: 'Родителю relative, бейджу absolute с top/right — упражнение «SALE в углу».' },
  'position-fixed-sticky': { topic: 't11', title: 'fixed и sticky', advice: 'fixed — к экрану, sticky — прилипает и требует top.' },
  'layers': { topic: 't11', title: 'z-index, inset, центрирование', advice: 'Слои через z-index, inset: 0, центр через left/top 50% и translate(-50%, -50%).' },
  // Урок 13
  'form-label': { topic: 't13', title: 'label и поле: for + id', advice: 'for у label = id поля; placeholder не заменяет label.' },
  'form-name': { topic: 't13', title: 'name — ключ данных формы', advice: 'Без name значение не уйдёт; id и name — разные задачи.' },
  'form-validation': { topic: 't13', title: 'Типы полей и проверка браузера', advice: 'type="email", required, minlength — что проверяет браузер, а что нет.' },
  'form-submit': { topic: 't13', title: 'Отправка: form и type="submit"', advice: 'Все поля внутри form, кнопка type="submit"; type="button" не отправляет.' },
  'form-select': { topic: 't13', title: 'select, option и textarea', advice: 'value у option попадает в данные; пустой вариант-подсказка; textarea для текста.' },
  'media-queries': { topic: 't13', title: 'Адаптив: @media (min-width)', advice: 'База для телефона, @media (min-width: …) переопределяет для широкого экрана.' },
  'states-transition': { topic: 't13', title: 'Состояния: hover и transition', advice: 'transition пишется в обычное правило, а не только в :hover.' },
  // Урок 14
  'git-basics': { topic: 't14', title: 'Git и GitHub, init, status', advice: 'Git — история на компьютере, GitHub — хранилище в сети; init и status.' },
  'git-cycle': { topic: 't14', title: 'Цикл status → add → commit → push', advice: 'Пройти цикл на своём проекте; commit — локально, push — на GitHub.' },
  'git-remote': { topic: 't14', title: 'clone, pull и ошибки push', advice: 'clone вместо ZIP; при rejected — pull --ff-only, не --force.' },
  'git-pages': { topic: 't14', title: 'GitHub Pages и пути', advice: 'Пути ./styles.css, а не /styles.css; включение Pages из ветки main.' },
  // Урок 15
  'github-sync': { topic: 't15', title: 'remote, push и pull', advice: 'origin — имя адреса; push — туда, pull — оттуда; [behind] — сначала pull.' },
  'github-pages': { topic: 't15', title: 'GitHub Pages', advice: 'Pages публикует main из корня: index.html в корне, пути и регистр как в файлах.' },
  // Урок 16
  'git-branches': { topic: 't16', title: 'Ветки и merge', advice: 'switch -c — своя ветка; merge вливает указанную ветку в текущую.' },
  'git-conflict': { topic: 't16', title: 'Конфликт слияния', advice: 'Выбрать итог, удалить все маркеры, add и commit.' },
  'git-pr': { topic: 't16', title: 'Pull Request и ревью', advice: 'Ветка → push → PR → ревью → merge → у всех pull.' },
};

// Какой навык проверяет каждый вопрос (можно несколько — баллы делятся поровну).
export const QUESTION_SKILLS = {
  't01-tag': 'tag-element', 't01-element': 'tag-element', 't01-indent': 'tools', 't01-ide': 'tools',
  't01-close-order': 'nesting', 't01-void': 'void-elements', 't01-nesting-error': 'nesting',
  't02-doctype': 'doc-skeleton', 't02-body': 'doc-skeleton', 't02-title': 'head-content', 't02-head': 'head-content',
  't02-attr': 'attributes', 't02-index': 'doc-skeleton', 't02-error': 'doc-skeleton',
  't03-headings': 'headings-text', 't03-href': 'links', 't03-alt': 'images', 't03-lists': 'lists', 't03-target': 'links',
  't03-errors': ['links', 'images', 'headings-text'],
  't04-div': 'div-container', 't04-nav': 'semantics', 't04-match': 'semantics', 't04-path-img': 'paths', 't04-path-link': 'paths',
  't04-main-count': 'semantics', 't04-nav-text': 'semantics',
  't05-what': 'css-rule', 't05-span': 'span-inline', 't05-link': 'css-connect', 't05-rule': 'css-rule',
  't05-decoration': 'text-props', 't05-font-size': 'text-props', 't05-cascade': 'cascade-basic',
  't06-class-css': 'class-syntax', 't06-class-html': 'class-syntax', 't06-multi-class': 'class-syntax', 't06-same': 'cascade-basic',
  't06-inherit': 'inheritance', 't06-debug': 'css-debug', 't06-specificity': 'specificity',
  't07-padding': 'padding-margin', 't07-situations': ['padding-margin', 'border'], 't07-four': 'shorthand-sides',
  't07-border-style': 'border', 't07-content-box': 'box-sizing', 't07-border-box': 'box-sizing',
  't08-defaults': 'display-types', 't08-none': 'display-none', 't08-inline-width': 'display-types', 't08-badge': 'display-types',
  't08-where-flex': 'flex-container', 't08-inline-block': 'display-types',
  't09-justify': 'flex-axes', 't09-gap': 'flex-wrap-gap', 't09-column': 'flex-direction', 't09-between': 'flex-axes',
  't09-wrap': 'flex-wrap-gap', 't09-flex1': 'flex-grow', 't09-grow': 'flex-grow', 't09-trap': 'flex-container',
  't10-axes': 'grid-vs-flex', 't10-fr': 'grid-basics', 't10-repeat': 'grid-basics', 't10-span': 'grid-span',
  't10-margin-auto': 'margin-auto', 't10-choose': 'grid-vs-flex', 't10-fr-calc': 'grid-basics',
  't11-static': 'position-values', 't11-inset': 'layers', 't11-match': 'position-values', 't11-badge': 'position-badge',
  't11-sticky': 'position-fixed-sticky', 't11-zindex': 'layers', 't11-center': 'layers',
  't13-for': 'form-label', 't13-name': 'form-name', 't13-button': 'form-submit', 't13-validation': 'form-validation',
  't13-select': 'form-select', 't13-placeholder': 'form-label', 't13-media': 'media-queries', 't13-transition': 'states-transition',
  't13-debug': ['form-label', 'form-name', 'form-validation'],
  't14-git-vs-github': 'git-basics', 't14-init': 'git-basics', 't14-status': 'git-basics', 't14-cycle': 'git-cycle',
  't14-commit-local': 'git-cycle', 't14-message': 'git-cycle', 't14-clone': 'git-remote', 't14-rejected': 'git-remote', 't14-pages': 'git-pages',
  't15-remote': 'github-sync', 't15-push-pull': 'github-sync', 't15-behind': 'github-sync', 't15-pages-root': 'github-pages',
  't16-merge-into': 'git-branches', 't16-pr-flow': 'git-pr', 't16-conflict-steps': 'git-conflict', 't16-leftover': 'git-conflict',
};

// Навыки критериев практики: «задание:критерий».
export const CHECK_SKILLS = {
  'p1-profile:doctype': 'doc-skeleton', 'p1-profile:head': 'head-content', 'p1-profile:css-link': 'css-connect',
  'p1-profile:header-h1': 'semantics', 'p1-profile:nav': 'semantics', 'p1-profile:main-section': 'semantics',
  'p1-profile:img': 'images', 'p1-profile:list': 'lists', 'p1-profile:blank': 'links', 'p1-profile:footer': 'semantics', 'p1-profile:nesting': 'nesting',
  'p2-card:box-sizing': 'box-sizing', 'p2-card:width': 'sizes', 'p2-card:padding': 'padding-margin', 'p2-card:border': 'border',
  'p2-card:radius': 'border', 'p2-card:margin': 'padding-margin', 'p2-card:title-size': 'text-props', 'p2-card:price-color': 'text-props',
  'p2-card:price-weight': 'text-props', 'p2-card:badge-display': 'display-types', 'p2-card:badge-padding': 'shorthand-sides', 'p2-card:classes': 'class-syntax',
  'p3-header:flex': 'flex-container', 'p3-header:between': 'flex-axes', 'p3-header:center': 'flex-axes', 'p3-header:header-padding': 'shorthand-sides',
  'p3-header:menu-flex': 'flex-container', 'p3-header:menu-gap': 'flex-wrap-gap', 'p3-header:no-underline': 'descendant-selectors', 'p3-header:login': 'border',
  'p4-catalog:grid': 'grid-basics', 'p4-catalog:mobile': 'grid-basics', 'p4-catalog:gap': 'grid-basics', 'p4-catalog:media': 'media-queries',
  'p4-catalog:span': 'grid-span', 'p4-catalog:card-flex': 'flex-container', 'p4-catalog:column': 'flex-direction', 'p4-catalog:bottom': 'margin-auto',
  'p5-position:relative': 'position-badge', 'p5-position:absolute': 'position-badge', 'p5-position:corner': 'position-badge',
  'p5-position:fixed': 'position-fixed-sticky', 'p5-position:chat-corner': 'position-fixed-sticky', 'p5-position:z': 'layers',
  'p6-form:form': 'form-submit', 'p6-form:submit': 'form-submit', 'p6-form:name': 'form-name', 'p6-form:email': 'form-validation',
  'p6-form:phone': 'form-validation', 'p6-form:select': 'form-select', 'p6-form:textarea': 'form-select', 'p6-form:labels': 'form-label', 'p6-form:nesting': 'nesting',
  'p7-conflict:markers': 'git-conflict', 'p7-conflict:one-h1': 'git-conflict', 'p7-conflict:h1-both': 'git-conflict', 'p7-conflict:nav-both': 'git-conflict', 'p7-conflict:nesting': 'nesting',
};

export const skillsOfQuestion = (id) => [].concat(QUESTION_SKILLS[id] || []);
export const skillOfCheck = (taskId, checkId) => CHECK_SKILLS[`${taskId}:${checkId}`];
