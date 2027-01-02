// Код везде цветной (01.01, Кирилл: «код обязательно везде цветным должен быть»; docs/UX.md §5з77).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { highlight, codeInText, answersHtml, rich, fileLang, detectLang } from '../../web/app/core.js';

const read = (f) => fs.readFileSync(f, 'utf8');
// какие стили получает страница: её ссылки и всё, что они подключают через @import
const styles = (html) => {
  const seen = new Set(), add = (url) => {
    const f = url.startsWith('/engine/') ? 'course' + url : 'web' + url;
    if (seen.has(f) || !fs.existsSync(f)) return;
    seen.add(f);
    for (const m of read(f).matchAll(/@import url\("([^"]+)"\)/g)) add(m[1]);
  };
  for (const m of read(html).matchAll(/<link[^>]+href="(\/[^"?]+\.css)/g)) add(m[1]);
  return [...seen];
};

test('каждая страница, где раскрашивается код, подключает цвета кода', () => {
  const pages = [...fs.readdirSync('web').map((d) => `web/${d}/index.html`).filter((f) => fs.existsSync(f)), 'course/view/index.html'];
  let n = 0;
  for (const page of pages) {
    const dir = path.dirname(page), code = [read(page), ...(dir.startsWith('web/') ? fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => read(path.join(dir, f))) : [])].join('\n');
    if (!/\b(highlight|codeWindow|codeBlock|codeInText|tintField|inlineCode)\(/.test(code)) continue;
    n++;
    assert.ok(styles(page).includes('web/app/code.css'), `${page}: код размечен цветом, а цветов на странице нет`);
  }
  assert.ok(n >= 7, 'страницы с кодом нашлись: ' + n);
});

test('цвета кода описаны в одном файле', () => {
  const css = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? css(path.join(d, x.name)) : x.name.endsWith('.css') ? [path.join(d, x.name)] : []));
  assert.deepEqual(css('web').filter((f) => /\.tk-\w+[^{]*\{[^}]*color/.test(read(f))), ['web/app/code.css']);
});

test('каждый вид кода курса получает цвет, знаки не теряются', () => {
  const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  let n = 0;
  const walk = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, x.name); if (x.isDirectory()) walk(f); else if (fileLang(f) !== 'text') {
    const t = read(f), h = highlight(t, fileLang(f)); n++;
    assert.equal(plain(h), t, f);
    if (/[a-z]/i.test(t) && fileLang(f) !== 'bash') assert.match(h, /class="tk-/, f);
  } } };
  for (const t of ['html', 'js', 'ts', 'react', 'node', 'nest', 'git', 'plus']) for (const l of fs.readdirSync(`course/${t}`)) for (const d of ['project', 'materials/homework', 'materials/joint']) if (fs.existsSync(`course/${t}/${l}/${d}`)) walk(`course/${t}/${l}/${d}`);
  assert.ok(n > 200, 'файлов: ' + n);
});

// 02.01: «!</» считалось одним знаком, и закрывающий тег оставался белым; тип в угловых скобках был красным, как тег
test('тег после знака и тип в угловых скобках: у каждого свой цвет', () => {
  assert.match(highlight('<b>Доброе утро!</b>', 'js'), /<span class="tk-tag">&lt;\/b<\/span>/);
  const ts = highlight('createContext<HomeValue | null>(null); useState<string>("")', 'js');
  assert.match(ts, /<span class="tk-attr">HomeValue<\/span>/); assert.doesNotMatch(ts, /tk-tag/);
  assert.match(highlight('return <div>Hi<b>!</b></div>', 'js'), /<span class="tk-tag">&lt;b<\/span>/);
});

test('код внутри фразы: окрашен только код, русский текст обычный', () => {
  const codes = (h) => [...h.matchAll(/<code[^>]*>(.*?)<\/code>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.deepEqual(codes(codeInText('у .gallery две колонки repeat(2, 1fr).')), ['.gallery', 'repeat(2, 1fr)']);
  assert.deepEqual(codes(codeInText('const a = b ___ c; console.log(a);')), ['const a = b ___ c; console.log(a);']);
  assert.deepEqual(codes(codeInText('(поможет gradeOf). hours: сколько часов пропустил весь класс')), ['gradeOf', 'hours']); // скобка и точка фразы не код (js/12, шаг 7), hours это имя переменной
  // 02.01: скобка русской фразы между двумя кусками кода (htmlx/17, шаг 1; htmlx/21, шаг 1), имя из кода рядом, null и true сами по себе
  assert.deepEqual(codes(codeInText('--clay #8a4b2a (цвет глины), --cream #fbf7f2 (фон), --radius 20px.')), ['--clay #8a4b2a', '--cream #fbf7f2', '--radius 20px']);
  assert.deepEqual(codes(codeInText('обычный текст (.hero p) 28px')), ['.hero p']);
  assert.deepEqual(codes(codeInText('функция say(name), потом вызовите say. Диск C и файл a.js: вернётся null.')), ['say(name)', 'say', 'a.js', 'null']);
  assert.deepEqual(codes(codeInText('Откройте VS Code в 12:30 и нажмите Enter.')), []);
  assert.ok(!codeInText('<img src=x onerror=alert(1)>').includes('<img'), 'разметка из файла не исполняется');
  assert.match(rich('что вернёт `return 5`?'), /<code class="inline-code"><span class="tk-/);
  assert.ok(!rich('`<img src=x>`').includes('<img'));
});

// 02.01: комментарий после правила или свойства (перед ним перенос строки) красился как селектор
test('комментарий в CSS серый в любом месте файла', () => {
  const h = highlight('a { color: red; }\n\n/* ШАГ 2 */\n.b {\n  /* отступ */\n  margin: 0;\n}', 'css');
  assert.match(h, /<span class="tk-com">\/\* ШАГ 2 \*\/<\/span>/); assert.match(h, /<span class="tk-com">\/\* отступ \*\/<\/span>/);
  assert.match(h, /<span class="tk-sel">\.b<\/span>/); assert.match(h, /<span class="tk-prop">margin<\/span>/);
});

// 02.01: на слайде нет --text, и код в окне «Ваш вариант» был почти белым на белом
test('цвет букв в поле кода известен на каждой странице, где есть такое поле', () => {
  assert.doesNotMatch(read('web/app/code.css'), /var\(--text, #/);
  assert.match(read('course/engine/engine.css'), /body\.light\{[^}]*--ink:/);
});

// 02.01 (находки 12, 47, 53, 73, 223): обычные слова не код, код целиком код, порванных кусков нет
test('код внутри фразы: имя и путь целиком, знак фразы в рамку не попадает', () => {
  const codes = (s) => [...codeInText(s).matchAll(/<code>([^]*?)<\/code>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  for (const [s, want] of [
    ['../ выходит из папки pages, там ../index.html.', ['../', 'pages', '../index.html']],
    ['<p>Открыты <strong>с 8:00</strong></p>', ['<p>Открыты <strong>с 8:00</strong></p>']],
    ['undefined. −1 возвращает findIndex', ['undefined', '−1', 'findIndex']],
    ['rest: 3000 минус total', ['rest', 'total']],
    ['создайте репозиторий barbershop: Public и пустой', ['barbershop']],
    ['подпись оставьте: Update index.html 3) Снова вы', ['Update index.html']],
    ['1) сравните (total > 3) и say(name, 3) тут', ['total > 3', 'say(name, 3)']],
    ['Что изменит target="_blank"?', ['target="_blank"']],
    ['inset: 0 это top, right, bottom и left по нулю', ['inset: 0', 'top', 'right', 'bottom', 'left']],
    ['Что задаёт repeat(3, 1fr)?', ['repeat(3, 1fr)']],
    ['В сетке repeat(4, 1fr) 10 карточек', ['repeat(4, 1fr)']],
    ['с заголовком <h1>; <h1> на странице один', ['<h1>', '<h1>']],
    ['Стили пишут в CSS, .card это класс', ['.card']],
    ['Live Server открыл страницу, Git и React тоже слова', []],
    ['ищем через const a = map((x) => x.id) у списка', ['const a = map((x) => x.id)']],
  ]) assert.deepEqual(codes(s), want, s);
  assert.match(codeInText('font-size: 18px;'), /<span class="tk-prop">font-size<\/span>/);
});
// 02.01 (находки 141, 184): шрифтом кода стоял один верный вариант, и он был виден без чтения вопроса
test('варианты одного вопроса в одном виде', () => {
  assert.equal(answersHtml(['-1', 'undefined', '0', 'null']).code, true);
  assert.equal(answersHtml(['`map`', '`filter`']).code, true);
  const mix = answersHtml(['"105"', '15', 'NaN', 'Ошибку']);
  assert.equal(mix.code, false); assert.deepEqual(mix.html.map((h) => h.startsWith('<code class="inline-code">')), [true, true, true, false]);
  assert.equal(answersHtml(['Текст в рамке', 'Просто текст']).html.join(), 'Текст в рамке,Просто текст');
  assert.match(answersHtml(['`Привет, ${name}!`', "'Привет, ${name}!'"], { literal: true }).html[0], /`/, 'кавычки ответа не пропали');
});

test('class="…" в разметке не делает её JavaScript', () => {
  assert.equal(detectLang('<h2 class="title">Акция</h2>\n\n.title { color: red; }'), 'mixed');
  assert.equal(detectLang('class Cart { }'), 'js');
});

// 02.01, уроки Tailwind: строки без скобок оставались без цвета
test('CSS: @import и @custom-variant подряд, у каждой строки свой цвет', () => {
  const h = highlight('@import "tailwindcss";\n@custom-variant dark (&:where(.dark));\n\n@theme {\n  --color-brand: #7c3aed;\n}', 'css');
  for (const w of ['@import', '@custom-variant', '@theme']) assert.ok(h.includes(`<span class="tk-kw">${w}</span>`), w);
  assert.match(h, /tk-prop">--color-brand/);
});
