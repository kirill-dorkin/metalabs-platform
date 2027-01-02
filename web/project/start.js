// Проект урока с нуля (02.01, Кирилл: «прям с нуля прописывали команду, затем прописывали код… главное чтобы суть понимали, как и зачем»).
// Первая часть проекта на слайде: команды терминала, с которых такой проект начинается на самом деле, и зачем каждая. Берутся из файлов
// проекта: какие пакеты подключены, такие и ставим. Свои команды урока: поле start в project.json, [["команда", "зачем"], …]
const ABC = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ы: 'y', э: 'e', ю: 'yu', я: 'ya' };
// имя папки: из названия проекта, латиницей («Кино на крыше» → kino-na-kryshe), не больше трёх слов
export const folderOf = (title) => String(title).toLowerCase().replace(/[а-яё]/g, (c) => ABC[c] || '').match(/[a-z0-9]+/g).slice(0, 3)
  .reduce((a, w) => (a && a.length + w.length > 18 ? a : a ? a + '-' + w : w), '').replace(/(-\w+([oe]go|nom|noy|elym|ugaday|poymay))?(-(na|v|s|po|i|k|u|ot|do|o|dlya|protiv))?$/, '').replace(/-(na|v|s|o)$/, ''); // «Афиша ночной…» → afisha

const CD = ['cd', 'Заходим в папку: дальше команды работают в ней.'];
const npm = (names, why, dev = '') => (names.length ? [[`npm install ${dev}${names.join(' ')}`, why]] : []);

export function startOf(P, parsed) {
  if (P.start) return P.start;
  if (P.shell || P.commands?.some((c) => /commands\.sh/.test(c))) return []; // Git и Docker: команды и есть сам проект
  const dir = folderOf(P.title), cd = [`cd ${dir}`, CD[1]], mk = [`mkdir ${dir}`, 'Создаём папку: всё, что относится к проекту, лежит в ней.'];
  if (!parsed['package.json']) return [mk, cd, ['code .', 'Открываем папку в VS Code: здесь пишем код. На Mac сначала один раз: Cmd+Shift+P, «Install \'code\' command».']];
  const { dependencies = {}, devDependencies = {} } = JSON.parse(parsed['package.json'].map((p) => p.text).join('\n'));
  const code = Object.entries(parsed).filter(([f]) => /\.[jt]sx?$/.test(f)).flatMap(([, parts]) => parts.map((p) => p.text)).join('\n');
  const used = [...new Set([...code.matchAll(/(?:from|import)\s+["']((?:@[\w-]+\/)?[\w-]+)/g)].map((m) => m[1]))].filter((n) => dependencies[n] && !/^(react|react-dom|next|reflect-metadata|rxjs|@nestjs\/(common|core|platform-express))$/.test(n));
  const pair = (a, ...b) => { if (used.includes(a)) used.push(...b.filter((x) => !used.includes(x) && (dependencies[x] || devDependencies[x]))); }; // пакеты, которые работают только вместе
  pair('@prisma/client', 'prisma'); pair('class-validator', 'class-transformer'); pair('@nestjs/websockets', '@nestjs/platform-socket.io');
  if (dependencies.next) return [[`npx create-next-app@16 ${dir} --yes --no-cache-components`, 'Заготовка сайта на Next.js: страницы, TypeScript, сборка. Последнее слово выключает особый кэш, на курсе он не нужен.'], cd, ...npm(used, 'Пакеты, которые подключим в коде.'), ['npm run dev', 'Запускаем: адрес появится в терминале, правки видны сразу.']];
  if (dependencies['@nestjs/core']) return [[`npx @nestjs/cli new ${dir} -p npm`, 'Заготовка сервера NestJS: модуль, контроллер и настройки.'], cd, ...npm(used, 'Пакеты, которые подключим в коде.'), ['npm run start:dev', 'Запускаем сервер: после каждой правки он перезапустится сам.']];
  if (devDependencies.vite && !devDependencies.vitest) return [[`npm create vite@latest ${dir} -- --template ${dependencies.react ? 'react-ts' : 'vanilla-ts'}`, `Заготовка: страница, ${dependencies.react ? 'React, ' : ''}TypeScript и сборка Vite.`], cd,
    ['npm install', 'Скачиваем пакеты из package.json в папку node_modules.'], ...npm(used, 'Ещё пакеты, которые подключим в коде.'), ['npm run dev', 'Запускаем: адрес появится в терминале, правки видны сразу.']];
  const tools = ['typescript', 'tsx', '@types/express', 'vitest'].filter((n) => devDependencies[n]);
  return [mk, cd, ['npm init -y', 'Создаём package.json, паспорт проекта: имя, команды и пакеты.'], ...npm(used, 'Пакеты, которые подключим в коде.'),
    ...npm(tools, `Инструменты для работы: ${[tools.includes('typescript') && 'TypeScript проверяет типы', tools.includes('tsx') && 'tsx запускает файлы .ts', tools.includes('@types/express') && '@types/express описывает типы Express', tools.includes('vitest') && 'vitest запускает тесты'].filter(Boolean).join(', ')}.`, '-D ')];
}
