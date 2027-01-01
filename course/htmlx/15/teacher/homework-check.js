// Итог каждого шага: порядок строк, запись и текст своих описаний alt любые
const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const src = (img) => String((img && img.getAttribute('src')) || '—').replace(/^\.\//, '');
const size = (img) => ['width', 'height'].map((x) => (img && img.getAttribute(x)) || '—').join('×');
const alt = (img) => (img && clean(img.getAttribute('alt')) ? 'alt есть' : 'нет alt');
const file = (img) => (img && exists(img.getAttribute('src')) ? 'файл есть' : 'файл не найден');
// карточка: картинка и подпись в одном figure
const card = (f) => clean(f.querySelector('figcaption') && f.querySelector('figcaption').textContent) + ' (' + src(f.querySelector('img')) + ', ' + size(f.querySelector('img')) + ', ' + alt(f.querySelector('img')) + ')';
// за сколько секунд меняется свойство; transition только внутри :hover сюда не попадает, и это «рывком». Запись «0.3s» без свойства значит «все свойства»
const smooth = (el, prop) => {
  const t = css(el, 'transition').split(',').map((x) => x.trim()).find((x) => /^[\d.]+m?s$/.test(x) || x.split(' ').some((w) => w === prop || w === 'all'));
  const s = t && t.match(/([\d.]+)(ms|s)\b/);
  return s ? 'плавно за ' + (s[2] === 'ms' ? s[1] / 1000 : Number(s[1])) + ' с' : 'рывком';
};
// высоту шапки задают и через min-height, блока с прокруткой и через max-height: на странице то же самое
const high = (sel, also) => [css(sel, 'height'), css(sel, also)].find((v) => v !== '—') || '—';
const same = (list) => [...new Set(list)].join(' и ') || '—';
const goods = $$('.goods figure');

step(1);
const pot = $('#about img');
log('о мастерской: ' + src(pot) + ' · ' + size(pot) + ' · ' + alt(pot) + ' · ' + file(pot));
step(2);
log('посуда: ' + (goods.map(card).join(' / ') || 'карточек нет'));
// в описании есть название изделия: первое слово подписи
const named = goods.filter((f) => { const i = f.querySelector('img'), c = f.querySelector('figcaption'); return i && c && clean(i.getAttribute('alt')).toLowerCase().includes(clean(c.textContent).toLowerCase().split(' ')[0]); }).length;
log('название изделия в описании: ' + named + ' из 3');
step(3);
const map = $('main section#map'), plan = map && map.querySelector('figure');
log('раздел со схемой: ' + clean(map && map.querySelector('h2') && map.querySelector('h2').textContent) + ' · ' + (plan ? card(plan) : 'нет figure'));
log('ссылка в меню: ' + clean((($('nav a[href="#map"]') || {}).textContent)));
step(4);
log('углы карточек: ' + same($$('figure').map((f) => css(f, 'overflow').replace('clip', 'hidden') + ', ' + css(f, 'border-radius'))));
step(5);
const short = css('header', 'background'), bg = css('header', 'background-image') === '—' ? short : css('header', 'background-image');
const path = (/url\(["']?([^"')]+)/.exec(bg) || [])[1];
const fit = css('header', 'background-size') === '—' && /\/ ?cover/.test(short) ? 'cover' : css('header', 'background-size');
const place = css('header', 'background-position') === '—' && /\bcenter\b/.test(short) ? 'center' : css('header', 'background-position');
log('фон: ' + String(path || '—').replace(/^\.\//, '') + ' · ' + fit + ' · ' + (/^(center|50%)( (center|50%))?$/.test(place) ? 'середина' : place) + ' · файл ' + (exists(path) ? 'есть' : 'не найден') + ' · высота ' + high('header', 'min-height'));
step(6);
const scroll = [css('#schedule ul', 'overflow-y'), css('#schedule ul', 'overflow')].find((v) => v !== '—') || '—';
log('расписание: ' + (/^(auto|scroll)$/.test(scroll) ? 'прокрутка' : scroll) + ' · высота ' + high('#schedule ul', 'max-height'));
step(7);
const cols = (w) => css('.goods', 'grid-template-columns', w).replace(/repeat\((\d+), ([^()]+)\)/g, (m, k, x) => Array(Number(k)).fill(x).join(' ')).replace(/^(—|none|100%)$/, '1fr');
log('карточки: ' + css('.goods', 'display', 599) + ' · между карточками ' + css('.goods', 'row-gap', 599) + ' · на 599px ' + cols(599) + ' · на 600px ' + cols(600));
step(8);
const pics = $$('.goods img');
log('картинка под курсором: ' + same(pics.map((i) => hover(i, 'transform'))) + ' · ' + same(pics.map((i) => smooth(i, 'transform'))) + ' · карточка: ' + same(goods.map((f) => hover(f, 'transform').replace('—', 'не меняется'))) + ' · кувшин и схема: ' + same([pot, map && map.querySelector('img')].map((i) => (i ? hover(i, 'transform') : '—').replace('—', 'не меняется'))));
