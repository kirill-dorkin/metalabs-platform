// Итоговые стили по шагам ТЗ. Ступень 4: способ ученик выбирает сам, поэтому печатаем результат, а не слова из его кода
const zero = (v) => v.replace(/^(0px|0%)$/, '0');
const pos = (sel, w) => css(sel, 'position', w);
const z = (sel, w) => Number(css(sel, 'z-index', w)) || 0;
const sides = (sel, prop) => ['top', 'right', 'bottom', 'left'].map((s) => zero(css(sel, prop ? prop + '-' + s : s)));
const hex = (v) => v.replace(/^white$/, '#ffffff').replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').replace(/^rgb\(255, 255, 255\)$/, '#ffffff');
// цвет глины можно взять из переменной или написать числом
const own = (v) => hex(v).replace(/^#a65d36$/, 'var(--clay)').replace(/^#4a2a1a$/, 'var(--night)');
const round = (sel) => (parseFloat(css(sel, 'border-radius')) >= 15 && /px$/.test(css(sel, 'border-radius')) ? 'полукруглые' : css(sel, 'border-radius'));
// слой на весь блок: нули со всех сторон или угол и размер 100%
const full = (sel) => { const s = sides(sel), k = (a, b, size) => (s[a] === '0' && s[b] === '0') || ((s[a] === '0' || s[b] === '0') && /^100(%|vw|vh|dvh)$/.test(css(sel, size))); return k(0, 2, 'height') && k(1, 3, 'width') ? 'да' : 'нет'; };
// чёрный с прозрачностью: rgba или чёрный фон и opacity всему слою (у плёнки внутри ничего нет, результат тот же)
const film = (sel, solid) => { const c = css(sel, 'background-color'), m = c.match(/^rgba?\(0,? 0,? 0(?:,| \/) ?(\d*\.?\d+)(%?)\)$/), o = css(sel, 'opacity'); if (m && o === '—') return 'чёрный на ' + Math.round(m[1] * (m[2] ? 1 : 100)) + '%'; if (!solid && /^(black|#000|#000000|rgb\(0, 0, 0\))$/.test(c) && o !== '—') return 'чёрный на ' + Math.round(parseFloat(o) * (/%/.test(o) ? 1 : 100)) + '%'; return c === '—' ? 'цвета нет' : c; };
// содержимое ровно посередине: сетка или flex
const middle = (sel, w) => { const p = css(sel, 'place-items', w).split(' '), g = (a) => css(sel, a, w), ok = (...v) => v.includes('center'), d = g('display'); return (/grid/.test(d) && ok(g('align-items'), p[0], g('align-content'), g('place-content').split(' ')[0]) && ok(g('justify-items'), p[1] || p[0], g('justify-content'), g('place-content').split(' ').pop())) || (/flex/.test(d) && ok(g('align-items'), p[0], css(sel + ' > *', 'align-self', w)) && ok(g('justify-content'), g('place-content').split(' ').pop())); };
// карточка окна у нижнего края: сетка, flex в строку или столбиком, align-self у самой карточки
const low = (w) => { const g = (a) => css('.modal', a, w), d = g('display'), v = /flex/.test(d) && /^column/.test(g('flex-direction')) ? [g('justify-content')] : [css('.modal-card', 'align-self', w), g('align-items'), g('place-items').split(' ')[0], ...(/grid/.test(d) ? [g('align-content'), g('place-content').split(' ')[0]] : [])]; return /flex|grid/.test(d) && v.some((x) => /^(flex-)?end$/.test(x)); };
const smooth = (sel) => (/(^|, ?)(background(-color)?|all) ([\w-]+ )?(0?\.3s|300ms)|^(0?\.3s|300ms)/.test(css(sel, 'transition')) ? 'плавно за 0.3s' : 'не плавно');
step(1);
log('метка «' + text('.badge') + '»: ' + (/^inline-(block|flex|grid)$/.test(css('.badge', 'display')) ? 'по размеру слова' : 'display ' + css('.badge', 'display')) + ' · фон ' + css('.badge', 'background-color') + ' · воздух ' + sides('.badge', 'padding').join(' ') + ' · над меткой ' + css('.badge', 'margin-top') + ' · концы ' + round('.badge'));
step(2);
const C = '.sign .count';
log('кружок: ' + (pos('.sign') === '—' || pos('.sign') === 'static' ? 'считает не от кнопки' : 'считает от кнопки') + ' · ' + pos(C) + ' · сверху ' + css(C, 'top') + ' · справа ' + css(C, 'right'));
log('вид кружка: ' + css(C, 'width') + ' на ' + css(C, 'height') + ' · ' + (/^(50%|[1-9]\d+px)$/.test(css(C, 'border-radius')) ? 'круглый' : 'не круглый') + ' · фон ' + css(C, 'background-color') + ' · цифра ' + hex(css(C, 'color')) + ', ' + css(C, 'font-size') + ', ' + (middle(C) || (css(C, 'text-align') === 'center' && /^(—|20px)$/.test(css(C, 'line-height'))) ? 'посередине' : 'не посередине'));
step(3);
log('плёнка: ' + pos('.hero .shade') + ' · считает от ' + (/^(relative|absolute|sticky)$/.test(pos('.hero')) ? 'фото' : 'страницы') + ' · от края до края: ' + full('.hero .shade') + ' · ' + film('.hero .shade'));
log('надпись: ' + (/^(relative|absolute|sticky)$/.test(pos('.hero p')) && z('.hero p') >= z('.hero .shade') ? 'над плёнкой' : 'под плёнкой') + ' · фото бледное: ' + (css('.hero', 'opacity') === '—' ? 'нет' : 'да'));
step(4);
for (const w of [699, 700]) log(w + 'px: шапка ' + (pos('header', w) === 'sticky' && zero(css('header', 'top', w)) === '0' ? 'остаётся наверху, ' + (z('header', w) > Math.max(0, z('.hero', w), z('.hero p', w)) ? 'поверх страницы' : 'фото едет поверх неё') : 'уезжает'));
log('900px: колонка ' + (pos('aside', 900) === 'sticky' ? 'прилипает' : 'уезжает') + ' · от верха ' + css('aside', 'top', 900));
step(5);
log('окно: ' + pos('.modal') + ' · на весь экран: ' + full('.modal') + ' · ' + film('.modal', true) + ' · карточка на 699px ' + (low(699) ? 'внизу' : 'не внизу') + ', на 700px ' + (middle('.modal', 700) ? 'посередине' : 'не посередине'));
log('окно поверх шапки: ' + (z('.modal') > 0 && z('.modal') >= z('header') ? 'да' : 'нет'));
step(6);
const F = '.modal-card input', B = '.modal-card button';
const page = (el, prop) => css(el, prop) === 'inherit' || (css(el, prop) !== '—' && el.parentElement && css(el, prop) === css(el.parentElement, prop)); // тот же шрифт, что вокруг, в любой записи
const font = (sel) => (css(sel, 'font') === 'inherit' || (page($(sel), 'font-family') && page($(sel), 'font-size')) ? 'как на странице' : 'свой');
log('поля: ширина ' + css(F, 'width') + ' · внутри ' + sides(F, 'padding').join(' ') + ' · рамка ' + css(F, 'border-width') + ' ' + css(F, 'border-color') + ' · углы ' + css(F, 'border-radius') + ' · шрифт ' + font(F));
log('«Отправить»: фон ' + own(css(B, 'background-color')) + ' · буквы ' + hex(css(B, 'color')) + ', ' + css(B, 'font-weight').replace(/^700$/, 'bold') + ' · рамка ' + (/^(none|0|0px)$/.test(css(B, 'border').split(' ')[0]) || css(B, 'border-style') === 'none' || zero(css(B, 'border-width')) === '0' ? 'нет' : 'есть') + ' · внутри ' + sides(B, 'padding').join(' ') + ' · концы ' + round(B) + ' · шрифт ' + font(B));
step(7);
const focus = (prop) => [hover(F, prop, 1200, 'focus-visible'), hover(F, prop, 1200, 'focus')].find((v) => v !== '—') || '—';
log('поле с курсором: рамка ' + own(focus('border-color')) + ' · обводка браузера: ' + (/^(none|0)/.test(focus('outline')) ? 'нет' : 'есть'));
log('«Отправить» под мышью: ' + own(hover(B, 'background-color')) + ' · ' + smooth(B));
