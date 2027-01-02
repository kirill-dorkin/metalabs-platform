// Docker #1, дополнительное задание: проверка по коду (engine/code-check.js), код не выполняется
// Команды ученика: строки package.json или файла .sh, если их прислали так. Кавычки, порядок ключей и имена контейнеров не важны
const cmds = [...[...c.text(/(^|\/)package\.json$/).matchAll(/"((?:\\.|[^"\\])*)"/g)].map((m) => m[1]), ...c.text(/\.(sh|ps1|txt)$/).replace(/\\\r?\n\s*/g, ' ').split('\n')]
  .flatMap((x) => x.replace(/\\?["']/g, '').split(/&&|;/)).map((x) => x.trim().replace(/^docker container /, 'docker ')).filter((x) => /^(docker|npm)\b/.test(x));
const runs = (...res) => cmds.filter((x) => /^docker run\b/.test(x) && res.every((r) => r.test(x)));
const has = (...res) => cmds.some((x) => res.every((r) => r.test(x)));
const nameOf = (x) => x?.match(/--name[ =]([\w.-]+)/)?.[1] || '';
const BG = /\s(-\w*d\w*|--detach)(\s|$)/, NGINX = /\snginx(:[\w.-]+)?(\s|$)/, NODE = /\snode(:[\w.-]+)?\s/;
const port = (n) => new RegExp('\\s(-\\w*p|--publish)[ =]?([\\d.]+:)?' + n + ':80\\b');
// папка: -v ./site:/путь, $(pwd)/site, ${PWD}/site, %cd%/site или --mount
const folder = (from, to) => new RegExp('(-v|--volume)[ =]?\\S*' + from + '\\S*:' + to + '|--mount[ =]\\S*' + from + '\\S*' + to);
const HTML = '/usr/share/nginx/html';
const APP = [folder('game', '/app'), /(-w|--workdir)[ =]?\/app/, NODE];
step(1);
need('"play": папка game подставлена как /app, рабочая папка /app', () => runs(...APP).length > 0);
need('"play": команда node fortune.js, контейнер удаляется сам (--rm)', () => runs(/--rm/, NODE, /node \S*fortune\.js/).length > 0);
step(2);
need('"hello": после fortune.js стоит имя Бегимай', () => runs(...APP, /fortune\.js\s+'?Бегимай/).length > 0);
step(3);
need('"history": cat history.txt в контейнере', () => runs(...APP, /\scat\s+\S*history\.txt/).length > 0);
step(4);
need('"inside": ls в папке /app, ключа -v нет', () => runs(NODE, /\sls\b/, /\/app/).some((x) => !/\s(-v|--volume|--mount)\b/.test(x)));
