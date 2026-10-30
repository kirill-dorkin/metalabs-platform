// Темы = уроки первого месяца. По ним строится вся аналитика.
export const TOPICS = [
  { id: 't01', lesson: 1, title: 'Принципы HTML', hint: 'тег, элемент, вложенность, табуляция, редактор и IDE' },
  { id: 't02', lesson: 2, title: 'Структура HTML-документа', hint: 'doctype, html, head, body, атрибуты, index.html' },
  { id: 't03', lesson: 3, title: 'Контент: h1–h6, a, img, списки', hint: 'заголовки, абзацы, href, src, alt, ul/ol/li' },
  { id: 't04', lesson: 4, title: 'Семантика и пути', hint: 'div, header, nav, main, section, footer, относительные пути' },
  { id: 't05', lesson: 5, title: 'Знакомство с CSS', hint: 'подключение, правило, текстовые свойства, каскад, span' },
  { id: 't06', lesson: 6, title: 'Классы, селекторы, приоритеты', hint: 'class, id, специфичность, порядок правил, наследование' },
  { id: 't07', lesson: 7, title: 'Box Model', hint: 'width, padding, border, margin, box-sizing' },
  { id: 't08', lesson: 8, title: 'Display', hint: 'block, inline, inline-block, none, знакомство с flex' },
  { id: 't09', lesson: 9, title: 'Flexbox', hint: 'оси, justify-content, align-items, wrap, grow, shrink, basis' },
  { id: 't10', lesson: 10, title: 'Flexbox + Grid', hint: 'grid-template-columns, fr, repeat, gap, span, margin auto' },
  { id: 't11', lesson: 11, title: 'Позиционирование', hint: 'static, relative, absolute, fixed, sticky, z-index, inset' },
  { id: 't13', lesson: 13, title: 'Формы и финал HTML/CSS', hint: 'label/for/id, name, type, required, select, адаптив, состояния' },
  { id: 't14', lesson: 14, title: 'Git: локальный репозиторий', hint: 'init, status, add, commit, log, restore, .gitignore' },
  { id: 't15', lesson: 15, title: 'Git: GitHub и Pages', hint: 'remote, push, pull, clone, README, GitHub Pages' },
  { id: 't16', lesson: 16, title: 'Git: работа в команде', hint: 'ветки, switch, merge, конфликт, Pull Request' },
];

export const TOPIC_BY_ID = Object.fromEntries(TOPICS.map((t) => [t.id, t]));

export const LEVELS = {
  1: { title: 'Часть 1. Базовые понятия', short: 'База', points: 1, minutes: 0.5 },
  2: { title: 'Часть 2. Чтение кода', short: 'Понимание', points: 2, minutes: 1 },
  3: { title: 'Часть 3. Анализ и ошибки', short: 'Анализ', points: 3, minutes: 1.5 },
  4: { title: 'Часть 4. Практика: пишем код', short: 'Практика', points: 10, minutes: 9 },
};

export function topicLabel(id) {
  const t = TOPIC_BY_ID[id];
  return t ? `Урок ${t.lesson}. ${t.title}` : id;
}
