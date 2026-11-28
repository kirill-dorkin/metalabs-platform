// Пути маленькими буквами, описание для ссылки (публикацию проверяет ссылка на телефоне, не файлы)
step(1);
const paths = [...$$('img').map((i) => i.getAttribute('src')), ...$$('link[href]').map((l) => l.getAttribute('href'))].filter((p) => p && !/^([a-z]+:)?\/\//i.test(p));
log('путей с большими буквами: ' + paths.filter((p) => p !== p.toLowerCase()).length + ' из ' + paths.length);
step(2);
const d = attr('meta[name="description"]', 'content');
log('описание для ссылки: ' + (d === '—' ? 'нет' : d.length < 50 ? 'короче 50 знаков' : d.length > 160 ? 'длиннее 160 знаков' : 'есть'));
