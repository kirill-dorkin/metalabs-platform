// Цвет ученик пишет по-разному: rgba(255,255,255,.15), rgb(255 255 255 / 15%), внутри background, border или box-shadow.
// Приводим к одному виду «r g b / прозрачность», остальное значения возвращаем отдельно
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
const RGB = /rgba?\(([^)]*)\)/;
const color = (v) => {
  const m = RGB.exec(v);
  if (!m) return v;
  const n = (m[1].match(/[\d.]+%?/g) || []).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x)));
  return n.slice(0, 3).join(' ') + ' / ' + (n.length > 3 ? n[3] : 1);
};
const rest = (v) => v.replace(RGB, '').replace(/\b0px/g, '0').replace(/\s+/g, ' ').trim().replace(/^(\S+ \S+ \S+) 0$/, '$1');
const fill = (v) => (v === '—' ? v : color(v));
// плавно: в transition есть время и это свойство (или все свойства), без :hover
const smooth = (sel, prop) => {
  const t = css(sel, 'transition') !== '—' ? css(sel, 'transition') : css(sel, 'transition-property').replace('—', 'all') + ' ' + css(sel, 'transition-duration');
  const own = t.split(',').find((x) => new RegExp('(^|\\s)(' + prop + '|all)(\\s|$)').test(x)) || (/[a-z-]{3,}/.test(t.replace(/ease[a-z-]*|linear|cubic-bezier\S*/g, '')) ? '' : t);
  const s = /(^|\s)(\d*\.?\d+)(ms|s)(\s|$)/.exec(own);
  return s ? Number(s[2]) / (s[3] === 'ms' ? 1000 : 1) + 's' : 'нет';
};
const same = (list, f) => [...new Set(list.map(f))].join(' и ');
step(1);
const gf = $$('head link[rel="stylesheet"]').map((l) => l.getAttribute('href') || '').filter((h) => /fonts\.googleapis\.com/.test(h)).find((h) => /family=Lora\b/.test(h)) || '';
log('шрифт подключён: ' + (gf ? 'Lora' : 'нет'));
log('жирная толщина: ' + (/Lora:[^&]*wght@([^&]*)/.test(gf) && /700|\.\.[789]00/.test(/Lora:[^&]*wght@([^&]*)/.exec(gf)[1]) ? 'есть' : 'нет'));
step(2);
const ff = css('body', 'font-family');
log('шрифт страницы: ' + (/^["']?lora\b/.test(ff) ? 'Lora' : ff) + ' · запасной: ' + (/,\s*serif\s*$/.test(ff) ? 'serif' : 'нет'));
log('высота строки: ' + css('body', 'line-height'));
log('высота строки заголовков: ' + same(['h1', 'h2', 'h3'], (h) => css(h, 'line-height')));
step(3);
log('меню: ' + way('nav') + ' · между ссылками ' + css('nav', 'column-gap') + ' · ' + css('nav', 'flex-wrap'));
log('ссылка: отступ ' + ['top', 'right', 'bottom', 'left'].map((s) => css('nav a', 'padding-' + s)).join(' ') + ' · углы ' + css('nav a', 'border-radius') + ' · подчёркивание ' + css('nav a', 'text-decoration-line'));
log('фон ссылки: ' + fill(css('nav a', 'background-color')) + ' · под курсором ' + fill(hover('nav a', 'background-color')));
log('фон ссылки меняется за: ' + smooth('nav a', 'background-color|background'));
step(4);
log('колонка: ' + fill(css('aside', 'background-color')));
log('рамка колонки: ' + css('aside', 'border-top-width').replace('—', css('aside', 'border-width')) + ' · ' + fill(css('aside', 'border-top-color').replace('—', css('aside', 'border-color'))));
step(5);
const shadow = (v) => (v === '—' ? v : rest(v) + ' · ' + color(v));
log('тень карточек: ' + same($$('article'), (a) => shadow(css(a, 'box-shadow'))));
log('тень под курсором: ' + shadow(hover('article', 'box-shadow')));
log('тень меняется за: ' + smooth('article', 'box-shadow'));
step(6);
const pale = (v) => (v === '—' ? v : String(v.endsWith('%') ? parseFloat(v) / 100 : Number(v)));
log('мест нет: ' + text('.full h3') + ' · ' + pale(css('.full', 'opacity')) + ' · под курсором ' + pale(hover('.full', 'opacity')));
log('прозрачность меняется за: ' + smooth('.full', 'opacity') + ' · тень: ' + smooth('.full', 'box-shadow'));
log('полупрозрачных блоков: ' + $$('body *').filter((e) => css(e, 'opacity') !== '—').length + ' · под курсором ' + $$('body *').filter((e) => hover(e, 'opacity') !== '—').length);
step(7);
const cols = (w) => (css('#classes', 'display', w) === 'grid' ? css('#classes', 'grid-template-columns', w).replace(/repeat\((\d+), ([^()]+)\)/g, (m, n, x) => Array(Number(n)).fill(x).join(' ')).replace('—', '1fr') : '1fr');
log('колонки на 599px: ' + cols(599) + ' · на 600px: ' + cols(600));
log('между колонками: ' + css('#classes', 'column-gap', 600));
log('заголовок раздела: ' + css('#classes h2', 'grid-column', 600).replace(/\s*\/\s*/g, ' / ').replace(/^(span 2|1 \/ 3|1 \/ span 2)$/, '1 / -1'));
log('шрифт страницы на 599px: ' + css('body', 'font-size', 599).replace('—', '16px') + ' · на 600px: ' + css('body', 'font-size', 600));
