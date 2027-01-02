// Docker #2, практика урока: проверка по коду (engine/code-check.js), код не выполняется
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
step(1);
need('Dockerfile: FROM node и WORKDIR', () => some(first(), /^FROM (--\S+ )?node\b/i) && some(first(), /^WORKDIR /i));
need('пакеты и сборка: RUN npm ci, RUN npm run build', () => some(first(), INSTALL) && some(first(), BUILD));
need('CMD запускает dist/main.js', () => some(last(), START));
step(2);
need('"image": docker build -t имя .', () => !!image() && has(/^docker .*build\b.*\s(\.|\.\/)(\s|$)/));
need('"box": контейнер из этого образа, порт 3000 открыт', () => from(image(), port('\\d+', 3000)).length > 0);
step(3);
need('сначала package.json и npm ci, потом весь код', () => cached(first()) && some(first(), /^(COPY|ADD) .*(\.|src)/i) && at(first(), INSTALL) < at(first(), BUILD));
step(4);
need('.dockerignore: node_modules и dist', () => ignores('node_modules') && ignores('dist'));
need('.dockerignore: notes.txt и .env', () => ignores('notes.txt') && ignores('.env'));
step(5);
need('Dockerfile: ENV CANTEEN со значением', () => df.some((x) => /^ENV .*CANTEEN[ =]\S/i.test(x)));
need('"box": другое имя ключом -e CANTEEN=…', () => from(image(), /\s(-e|--env)[ =]?CANTEEN=\S/).length > 0);
step(6);
need('два этапа, первый с именем (AS)', () => stages.length > 1 && / AS \S+/i.test(first()[0]));
need('dist скопирован из первого этапа (COPY --from)', () => some(last(), /^COPY --from=\S+ .*dist/i));
need('во втором этапе пакеты без dev, исходного кода нет', () => some(last(), INSTALL) && last().some((x) => ONLYPROD.test(x)) && !some(last(), COPYALL));
