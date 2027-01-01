// Пути маленькими буквами и описание, «Спасибо» как главная (публикацию проверяет ссылка на телефоне, не файлы)
step(1);
const paths = [...$$('img').map((i) => i.getAttribute('src')), ...$$('link[href]').map((l) => l.getAttribute('href'))].filter((p) => p && !/^([a-z]+:)?\/\//i.test(p));
log('путей с большими буквами: ' + paths.filter((p) => p !== p.toLowerCase()).length + ' из ' + paths.length);
const d = attr('meta[name="description"]', 'content');
log('описание для ссылки: ' + (d === '—' ? 'нет' : d.length < 50 ? 'короче 50 знаков' : d.length > 160 ? 'длиннее 160 знаков' : 'есть'));
step(2);
open('thanks.html');
const links = $$('link[href]').map((l) => [l.getAttribute('rel') || '', l.getAttribute('href').trim().replace(/^\.\//, '')]);
log('«Спасибо»: иконка ' + (links.some(([rel, to]) => /icon/i.test(rel) && to === 'img/favicon.png') ? 'есть' : 'нет') + ' · шрифт ' + (links.some(([rel, to]) => /stylesheet/i.test(rel) && /^https:\/\/fonts\.googleapis\.com\/.*family=Rubik\b/.test(to)) ? 'как на главной' : 'другой'));
const call = $$('a').find((a) => /позвонить/i.test(a.textContent));
log('«Позвонить нам» → ' + (call ? (call.getAttribute('href') || '—').replace(/[\s()-]/g, '') : 'нет ссылки'));
