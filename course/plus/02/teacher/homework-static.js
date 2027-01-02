// Docker #2, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
// Dockerfile: строки без комментариев, этапы (каждый FROM начинает новый). Имена этапов, порядок ключей и кавычки не важны
const df = c.text(/(^|\/)(Dockerfile|[\w-]+\.Dockerfile)(\.txt)?$/i).replace(/^\s*#.*$/gm, '').replace(/\\\r?\n\s*/g, ' ').split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean);
const stages = []; for (const x of df) { if (/^FROM /i.test(x)) stages.push([]); stages.at(-1)?.push(x); }
const last = () => stages.at(-1) || [], first = () => stages[0] || [];
const at = (list, re) => list.findIndex((x) => re.test(x));
const some = (list, re) => at(list, re) >= 0;
const COPYALL = /^(COPY|ADD) (--\S+ )*\.\/? (\.\/?|\/?app\/?)$/i, LIST = /^(COPY|ADD) (?!.*--from).*package/i, INSTALL = /^RUN .*npm (ci|install|i)\b/i, BUILD = /^RUN .*(npm run build|tsc)\b/i;
const ONLYPROD = /(--omit[ =]dev|--production|--only[ =]prod|NODE_ENV[ =]"?production)/;
const START = /^(CMD|ENTRYPOINT) .*(main\.js|npm.*start)/i;
// пакеты ставятся раньше, чем копируется весь код
const cached = (s) => some(s, LIST) && some(s, INSTALL) && at(s, LIST) < at(s, INSTALL) && (!some(s, COPYALL) || at(s, INSTALL) < at(s, COPYALL));
const ignored = c.text(/(^|\/)\.?dockerignore(\.txt)?$/i).split('\n').map((x) => x.trim().replace(/^(\.\/|\/|\*\*\/)/, '').replace(/\/(\*\*?)?$/, '')).filter((x) => x && !x.startsWith('#'));
const ignores = (name) => ignored.some((x) => new RegExp('^' + x.replace(/[.+()]/g, '\\$&').replace(/\*+/g, '.*') + '$').test(name));
// Команды ученика: строки package.json или файла .sh, если их прислали так. Кавычки, порядок ключей и имена контейнеров не важны
const cmds = [...[...c.text(/(^|\/)package\.json$/).matchAll(/"((?:\\.|[^"\\])*)"/g)].map((m) => m[1]), ...c.text(/\.(sh|ps1|txt)$/).replace(/\\\r?\n\s*/g, ' ').split('\n')]
  .flatMap((x) => x.replace(/\\?["']/g, '').split(/&&|;/)).map((x) => x.trim().replace(/^docker container /, 'docker ')).filter((x) => /^(docker|npm)\b/.test(x));
const runs = (...res) => cmds.filter((x) => /^docker run\b/.test(x) && res.every((r) => r.test(x)));
const has = (...res) => cmds.some((x) => res.every((r) => r.test(x)));
const nameOf = (x) => x?.match(/--name[ =]([\w.-]+)/)?.[1] || '';
const BG = /\s(-\w*d\w*|--detach)(\s|$)/, port = (a, b) => new RegExp('\\s(-\\w*p|--publish)[ =]?([\\d.]+:)?' + a + ':' + b + '\\b');
// docker build -t имя . → имя; контейнеры из этого образа
const image = () => cmds.map((x) => x.match(/^docker (?:buildx |image )?build\b.*\s(?:-t|--tag)[ =]?([\w./-]+)/)?.[1]).find(Boolean) || '';
const from = (name, ...res) => (name ? runs(new RegExp('\\s' + name + '(:\\w+)?(\\s|$)'), ...res) : []);
const second = (p) => from(image(), BG, /--name/, port(p, 3000))[0];
step(1);
need('первый этап с именем: FROM node … AS …', () => /^FROM (--\S+ )?node\b.* AS \S+/i.test(first()[0] || ''));
need('пакеты ставятся до копирования кода, потом npm run build', () => cached(first()) && at(first(), INSTALL) < at(first(), BUILD));
step(2);
need('второй этап: dist из первого (COPY --from)', () => stages.length > 1 && some(last(), /^COPY --from=\S+ .*dist/i));
need('пакеты без dev, исходного кода во втором этапе нет', () => stages.length > 1 && some(last(), INSTALL) && last().some((x) => ONLYPROD.test(x)) && !some(last(), COPYALL));
need('CMD запускает dist/main.js', () => some(last(), START));
step(3);
need('.dockerignore: node_modules, dist, .git', () => ignores('node_modules') && ignores('dist') && ignores('.git'));
need('.dockerignore: .env и private.txt', () => ignores('.env') && ignores('private.txt'));
step(4);
need('ENV SHELTER со значением «Мурлыка», стоит в последнем этапе', () => last().some((x) => /^ENV .*SHELTER[ =]["']?Мурлыка/i.test(x)));
need('"murka": образ запущен в фоне, с именем, порт 3000', () => !!second(3000));
step(5);
need('"tails": тот же образ, порт компьютера 3001', () => !!second(3001) && nameOf(second(3001)) !== nameOf(second(3000)));
need('"tails": название через -e SHELTER=…', () => from(image(), port(3001, 3000), /\s(-e|--env)[ =]?SHELTER=\S/).length > 0);
step(6);
need('"stop": оба контейнера остановлены и удалены', () => [3000, 3001].every((p) => { const n = nameOf(second(p)), me = new RegExp('\\s' + n + '(\\s|$)'); return !!n && has(/^docker rm\b/, me) && (has(/^docker stop\b/, me) || has(/^docker rm\b.*\s(-\w*f\w*|--force)/)); }));
