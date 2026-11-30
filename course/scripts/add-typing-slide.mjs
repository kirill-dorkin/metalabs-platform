// «Печатаем код» (29.11, Кирилл: «новый вид слайда к каждому навыку с кодом: напечатайте код за столько-то времени»): вставить слайд
// type: 'type' перед первой практикой урока. Коды тем движок собирает сам из объяснений (course/engine/engine.js typeItems), поэтому
// в данных урока только сам слайд. Повторный запуск ничего не меняет. Запуск: node course/scripts/add-typing-slide.mjs [урок…]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const COURSE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SLIDE = "{ type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, "
  + "self: \"Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.\", "
  + "notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },";

// какие коды движок наберёт из объяснений — тот же отбор, что в презентации (engine.js typeCut, typeSnippet): без кодов слайд не нужен
const E = fs.readFileSync(path.join(COURSE, 'engine', 'engine.js'), 'utf8');
const X = {}; vm.runInNewContext(E.slice(E.indexOf('function typeCut('), E.indexOf('let TYPE_ITEMS')) + ';this.typeSnippet = typeSnippet;', X);
const codesOf = (file) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(file, 'utf8'), c); const L = c.window.LESSON; return L.slides.filter((s) => s.type === 'theory' && s.code).map((s) => X.typeSnippet(s.code, L.track === 'git')).filter(Boolean).length; };

const ids = process.argv.slice(2).length ? process.argv.slice(2)
  : fs.readdirSync(COURSE).filter((t) => fs.statSync(path.join(COURSE, t)).isDirectory()).flatMap((t) => fs.readdirSync(path.join(COURSE, t)).filter((n) => fs.existsSync(path.join(COURSE, t, n, 'lesson.js'))).map((n) => t + '/' + n));
let added = 0;
for (const id of ids) {
  const file = path.join(COURSE, id, 'lesson.js');
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes("type: 'type'")) continue;
  if (!codesOf(file)) { console.log('в объяснениях нет кода для набора: ' + id); continue; }
  const lines = src.split('\n');
  // слайд практики — в одну строку «{ … type: 'practice' … }» или в несколько: тогда «{» на одной из строк выше
  let at = lines.findIndex((l) => /\btype: 'practice'/.test(l));
  while (at > 0 && !/^\s*\{/.test(lines[at])) at--;
  if (at < 0 || !/^\s*\{/.test(lines[at])) { console.log('нет практики: ' + id); continue; }
  lines.splice(at, 0, lines[at].match(/^\s*/)[0] + SLIDE);
  fs.writeFileSync(file, lines.join('\n'));
  added++;
}
console.log('слайд добавлен в уроков: ' + added);
