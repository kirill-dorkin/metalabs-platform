// Подготовка к уроку (SPEC.md, модуль 9): что ученику сделать ДО урока — из содержания курса → engine/prep.json.
// Только то, без чего урок встанет: новый инструмент, установка, «npm install» (качает пакеты — нужен интернет и время).
// У каждого пункта — как проверить самому («node -v показывает версию»).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = path.join(ROOT, 'course');
const course = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'course.json'), 'utf8'));

const ITEMS = {
  vscode: { title: 'Установить VS Code', check: 'VS Code открывается, в нём можно открыть папку (File → Open Folder)' },
  chrome: { title: 'Установить Google Chrome', check: 'F12 открывает инструменты разработчика' },
  docker: { title: 'Установить Docker Desktop и запустить его', check: 'в терминале «docker run hello-world» печатает «Hello from Docker!»' },
  git: { title: 'Установить Git', check: 'в терминале «git --version» показывает версию' },
  github: { title: 'Завести аккаунт на GitHub', check: 'вы вошли на github.com и помните логин и пароль' },
  gitname: { title: 'Представиться Git', check: '«git config --global user.name» показывает ваше имя, «git config --global user.email» — почту с GitHub' },
  liveserver: { title: 'Расширение Live Server в VS Code', check: 'внизу VS Code есть кнопка «Go Live»: она открывает index.html в браузере' },
  node: { title: 'Установить Node.js 20 или новее', check: 'в терминале «node -v» показывает v20 или больше, «npm -v» — версию' },
  install: { title: 'Скачать ZIP практики и выполнить «npm install» заранее', check: 'в папке практики появилась папка node_modules (нужен интернет, 1–3 минуты)' },
  db: { title: 'Создать базу практики: «npm run db»', check: 'команда закончилась без ошибок (после «npm install»)' },
  reactdev: { title: 'Расширение React Developer Tools в Chrome', check: 'в F12 есть вкладка «Components»' },
};

const has = (dir, re) => fs.existsSync(dir) && fs.readdirSync(dir, { recursive: true }).some((f) => re.test(String(f)) && !String(f).includes('node_modules'));
const text = (dir) => { if (!fs.existsSync(dir)) return ''; let t = ''; for (const f of fs.readdirSync(dir, { recursive: true })) { const p = path.join(dir, String(f)); if (!String(f).includes('node_modules') && fs.statSync(p).isFile() && /\.(md|js|ts|tsx|json|html|css)$/.test(p) && fs.statSync(p).size < 300000) t += fs.readFileSync(p, 'utf8') + '\n'; } return t; };

const out = {};
// уроки по выбору группы (02.01) лежат в course/plus/NN, но готовятся по темам: «первый урок» у каждой темы свой
const topics = (course.electives?.topics || []).map((t) => ({ id: t.id, lessons: t.lessons }));
for (const t of [...course.tracks, ...topics]) {
  t.lessons.forEach((l, i) => {
    const id = l.id || t.id + '/' + String(l.n).padStart(2, '0');
    const dir = path.join(C, id);
    const mats = path.join(dir, 'materials');
    const all = text(mats) + (fs.existsSync(path.join(dir, 'lesson.js')) ? fs.readFileSync(path.join(dir, 'lesson.js'), 'utf8') : '');
    const keys = [];
    if (t.id === 'html' && i === 0) keys.push('vscode', 'chrome');
    if (t.id === 'git' && i === 0) keys.push('git', 'github', 'gitname');
    if (t.id === 'js' && /Live Server/.test(text(mats))) keys.push('liveserver');
    if (t.id === 'docker') keys.push('docker');
    const npm = has(mats, /(^|[\\/])package\.json$/);
    if (npm && (i === 0 || !['ts', 'react', 'node', 'nest'].includes(t.id))) keys.push('node');
    if (npm) keys.push('install');
    if (/^\s*"db": /m.test(text(mats))) keys.push('db'); // команда есть в package.json практики: с NestJS #9 базу создаёт первый шаг, сам урок
    if (t.id === 'react' && /React (Developer Tools|DevTools)|вкладк[а-я]* Components/.test(all)) keys.push('reactdev');
    if (keys.length) out[id] = [...new Set(keys)].map((k) => ({ key: k, ...ITEMS[k] }));
  });
}
fs.writeFileSync(path.join(ROOT, 'engine', 'prep.json'), JSON.stringify(out, null, 1));
console.log('✓ engine/prep.json: уроков с подготовкой — ' + Object.keys(out).length);
