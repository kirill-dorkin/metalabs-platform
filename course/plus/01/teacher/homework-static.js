// Docker #1, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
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
const site = (dir, n) => runs(BG, NGINX, port(n), folder(dir, HTML))[0];
const both = (re) => [site('old', 8081), site('new', 8082)].every((x) => nameOf(x) && has(re, new RegExp('\\s' + nameOf(x) + '(\\s|$)')));
step(1);
need('"old": nginx в фоне, порт 8081, папка old', () => !!site('old', 8081));
need('у контейнера есть имя (--name)', () => !!nameOf(site('old', 8081)));
step(2);
need('"new": nginx в фоне, порт 8082, папка new', () => !!site('new', 8082));
need('имя у второго контейнера своё, не как у первого', () => !!nameOf(site('new', 8082)) && nameOf(site('new', 8082)) !== nameOf(site('old', 8081)));
step(3);
need('"list": docker ps с --filter', () => has(/^docker (ps|ls)\b/, /(--filter|\s-f)[ =]/));
need('столбцы имя и состояние: --format', () => has(/^docker (ps|ls)\b/, /--format/, /\.Names/, /\.(State|Status)/));
step(4);
need('new/index.html: «Скидка дня: 15%»', () => /Скидка дня\D*15\s*%/.test(c.text(/(^|\/)index\.html$/)));
step(5);
need('"logs": последние 5 строк журнала нового сайта', () => !!nameOf(site('new', 8082)) && has(/^docker logs\b/, /(--tail|\s-n)[ =]?5\b/, new RegExp('\\s' + nameOf(site('new', 8082)) + '(\\s|$)')));
step(6);
need('"stop": оба контейнера остановлены и удалены', () => both(/^docker rm\b/) && (both(/^docker stop\b/) || has(/^docker rm\b.*\s(-\w*f\w*|--force)/)));
need('"start": запускает оба сайта', () => ((has(/^npm run old/) && has(/^npm run new/)) || runs(port(8081)).length + runs(port(8082)).length > 2));
