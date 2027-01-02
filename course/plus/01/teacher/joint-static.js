// Docker #1, практика урока: проверка по коду (engine/code-check.js), код не выполняется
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
const cafe = () => runs(BG, /--name/, NGINX)[0];
step(1);
need('"check": версия Node из контейнера, docker run --rm … node --version', () => runs(/--rm/, NODE, /node (--version|-v)/).length > 0);
step(2);
need('"start": nginx в фоне (-d) и с именем (--name)', () => !!cafe());
need('порт 80 контейнера открыт на компьютере (-p 8080:80)', () => runs(NGINX, port('\\d+')).length > 0);
step(3);
need('"list": docker ps', () => has(/^docker (ps|ls)\b/));
need('"logs": docker logs и имя контейнера', () => !!nameOf(cafe()) && has(/^docker logs\b/, new RegExp('\\s' + nameOf(cafe()) + '(\\s|$)')));
step(4);
need('"stop": контейнер остановлен и удалён (docker stop и docker rm)', () => !!nameOf(cafe()) && has(/^docker rm\b/, new RegExp('\\s' + nameOf(cafe()) + '(\\s|$)')) && (has(/^docker stop\b/, new RegExp('\\s' + nameOf(cafe()) + '(\\s|$)')) || has(/^docker rm\b.*\s(-\w*f\w*|--force)/)));
step(5);
need('папка site подставлена в ' + HTML + ' (-v)', () => runs(NGINX, folder('site', HTML)).length > 0);
step(6);
need('site/menu.html: латте стоит 200 сом', () => /Латте\D*200/.test(c.text(/menu\.html$/)));
