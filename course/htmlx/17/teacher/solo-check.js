const has = (v) => v + (css(':root', v) !== '—' ? ' есть' : ' нет');
step(1);
log('переменные: ' + ['--violet', '--paper'].map(has).join(' · '));
step(2);
log('шапка: ' + css('header', 'background-color') + ' · страница: ' + css('body', 'background-color'));
step(3);
log('подводка: ' + css('#teacher > p', 'font-size') + ' · текст карточки: ' + css('#teacher article p', 'font-size'));
step(4);
log('Тимур: ' + css('#teacher article h3', 'color') + ' · Алия: ' + css('#teacher .away h3', 'color'));
