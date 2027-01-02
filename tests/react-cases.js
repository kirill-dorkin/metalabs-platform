// Общие случаи автопроверки React: их проходят обе проверки — на сервере в песочнице (tests/lesson/react-check.test.js, по ней оценка)
// и в настоящем Chrome (tests/ui/react-check.test.js, живая страница). Один урок: REACT_ONLY=react/05
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { exportReact } from '../scripts/export-react.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHECKS = exportReact({ log: () => {} });

export function read(dir, pre = '', out = {}) {
  for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) read(p, pre + f + '/', out); else out[pre + f] = fs.readFileSync(p, 'utf8'); }
  return out;
}
export const solution = (id, part) => read(path.join(ROOT, 'course', id, 'teacher', part + '-solution'));
export const starter = (id, part) => read(path.join(ROOT, 'course', id, 'materials', part));
export const states = (r, s) => r.steps.filter((x) => x.state === s).map((x) => x.n);
export const swap = (files, name, from, to) => { assert.ok(files[name].includes(from), `${name}: нет «${from}»`); return { ...files, [name]: files[name].replace(from, to) }; };

// test(имя, функция) и run(урок, часть, файлы) → результат проверки
export function cases(test, run) {
  for (const [id, parts] of Object.entries(CHECKS)) {
    if (process.env.REACT_ONLY && !process.env.REACT_ONLY.split(',').includes(id)) continue;
    for (const [part, t] of Object.entries(parts)) {
      test(`${id} ${part}: решение проходит, заготовка нет`, async () => {
        const checked = t.steps.filter((s) => s.checked).map((s) => s.n);
        const good = await run(id, part, solution(id, part));
        assert.deepEqual(states(good, 'ok'), checked, 'решение: ' + JSON.stringify({ steps: good.steps.filter((s) => s.state !== 'ok'), first: good.first, notes: good.notes }));
        assert.equal(good.first, null);
        const empty = await run(id, part, starter(id, part));
        assert.deepEqual(states(empty, 'ok'), [], 'заготовка');
        assert.ok(empty.first, 'у заготовки есть первый несделанный шаг');
      });
    }
  }

  if (process.env.REACT_ONLY) return;

  // 02.01: значок у надписи кнопки («✓ Только в наличии») ронял этот шаг и следующий
  test('значок рядом с надписью кнопки не мешает, другая надпись мешает', async () => {
    const all = (files, from, to) => { let n = 0; const out = Object.fromEntries(Object.entries(files).map(([f, x]) => [f, /\.tsx$/.test(f) ? x.replaceAll(from, () => { n++; return to; }) : x])); assert.ok(n, 'нет «' + from + '»'); return out; };
    const r = await run('react/04', 'homework', all(solution('react/04', 'homework'), />(\s*)Только в наличии/g, '>✓ Только в наличии'));
    assert.equal(r.first, null, JSON.stringify(r.first));
    const other = await run('react/04', 'homework', all(solution('react/04', 'homework'), />(\s*)Только в наличии/g, '>Показать все'));
    assert.ok(states(other, 'bad').includes(6), JSON.stringify(other.first));
  });

  // 02.01.2027: на занятом компьютере страница появлялась позже первого нажатия, и верное домашнее теряло шаги 6 и 7
  test('страница появилась не сразу: проверка ждёт её, а не снимает шаги', async () => {
    const f = solution('react/04', 'homework'), main = f['src/main.tsx'], at = main.search(/^(ReactDOM\.)?createRoot/m);
    assert.ok(at > 0, 'нет createRoot');
    const r = await run('react/04', 'homework', { ...f, 'src/main.tsx': main.slice(0, at) + 'setTimeout(() => {' + main.slice(at) + '}, 150);\n' });
    assert.deepEqual([states(r, 'bad'), r.first], [[], null], JSON.stringify(r.first));
  });

  // 02.01: прислали один App.tsx из двух файлов: ставилась двойка за пустую заготовку вместо второго файла
  test('нужный файл не прислан: просим его, а не ставим оценку; ошибка в import при целой папке это работа', async () => {
    const src = solution('react/09', 'homework'), only = (...names) => Object.fromEntries(names.map((f) => [f, src[f]]));
    const r = await run('react/09', 'homework', only('src/App.tsx'));
    assert.ok(r.empty, JSON.stringify(r.notes));
    assert.match(r.notes[0], /^Не хватает файла src\/CartContext\.tsx\. Пришлите все файлы/);
    const part = await run('react/09', 'homework', { ...only('src/CartContext.tsx'), 'src/App.tsx': 'import { Panel } from "./components/Panel";\n' + src['src/App.tsx'].replace('<main', '<Panel /><main') });
    assert.ok(part.empty, JSON.stringify(part.notes));
    assert.match(part.notes[0], /src\/components\/Panel/);
    const css = solution('react/02', 'homework');
    assert.match((await run('react/02', 'homework', Object.fromEntries(Object.entries(css).filter(([f]) => /\.tsx$/.test(f))))).notes[0], /^Не хватает файла src\/components\/ProductCard\.module\.css/);
    const two = await run('react/09', 'homework', only('src/App.tsx', 'src/CartContext.tsx'));
    assert.deepEqual([two.empty, two.done], [undefined, two.total], 'этих двух файлов хватает');
    const typo = await run('react/09', 'homework', { ...starter('react/09', 'homework'), ...src, 'src/App.tsx': src['src/App.tsx'].replace('./CartContext', './CartContex') });
    assert.ok(!typo.empty, 'папка целая: это ошибка в коде, работу принимаем');
    assert.match(typo.notes[0], /^src\/App\.tsx, строка \d+: import ведёт к файлу/);
  });
  // [урок, часть, файл, что испортили, шаг, который должен упасть]
  const BROKEN = [
    ['react/03', 'homework', 'src/App.tsx', 'Math.max(1, qty - 1)', 'qty - 1', 2],
    ['react/04', 'homework', 'src/App.tsx', 'onClick={() => setSort("desc")}', 'onClick={() => setSort("asc")}', 5],
    ['react/05', 'homework', 'src/App.tsx', 'ignore = true;', '', 7],
    ['react/06', 'homework', 'src/App.tsx', '{form.description.length} / 200', '{form.description.length} из 200', 5],
    ['react/07', 'homework', 'src/App.tsx', '[...products].sort((a, b) => a.price - b.price)', 'products', 3],
    ['react/09', 'homework', 'src/CartContext.tsx', 'localStorage.setItem("cart", JSON.stringify(items));', '', 9],
    ['react/12', 'homework', 'src/App.tsx', 'Заказ на ', 'Заказ: ', 8],
    ['react/13', 'homework', 'src/catalogSlice.ts', '{ condition: (cat, { getState }) => (getState() as RootState).catalog.status[cat] !== "ok" }', '{}', 5],
    ['react/16', 'homework', 'src/App.tsx', 'console.log("Откат: " + error.message);', '', 7],
    ['react/01', 'solo', 'src/App.tsx', 'height: 80', 'height: 60', 6],
    ['react/03', 'solo', 'src/App.tsx', 'Math.min(100, hp + 50)', 'hp + 50', 3],
    ['react/05', 'solo', 'src/App.tsx', 'console.log("Таймер остановлен");', '', 6],
    ['react/06', 'solo', 'src/App.tsx', '"сильный"', '"средний"', 7],
    ['react/08', 'solo', 'src/App.tsx', 'localStorage.setItem("reviews", JSON.stringify(reviews));', '', 7],
    ['react/10', 'solo', 'src/App.tsx', 'if (intervalRef.current !== null) return;', '', 4],
    ['react/13', 'solo', 'src/usersSlice.ts', '.current?.id !== id', '.current?.id !== -1', 7],
    ['react/14', 'solo', 'src/hooks/useCounter.ts', 'Math.min(max', 'Math.min(99', 2],
    ['react/16', 'solo', 'src/App.tsx', '"saving"', '""', 7],
    ['react/17', 'solo', 'src/pages/HabitsPage.tsx', 'Здесь пока пусто', 'Нет', 8],
  ];
  for (const [id, part, file, from, to, n] of BROKEN) {
    test(`${id} ${part}: испорчен шаг ${n} — не сделан именно он`, async () => {
      const r = await run(id, part, swap(solution(id, part), file, from, to));
      assert.deepEqual(states(r, 'bad'), [n], JSON.stringify(r));
      assert.equal(r.first.n, n);
      assert.ok(r.first.expected.length && r.first.mine.length, 'сказано, что ждали и что вышло');
    });
  }

  test('написано иначе, чем в решении, но по ТЗ: проходит', async () => {
    const all = (id, part, files) => run(id, part, files).then((r) => assert.deepEqual([states(r, 'bad'), r.first], [[], null], id + ': ' + JSON.stringify(r)));
    // дефис вместо тире и минуса, без пробела, свои классы и обёртки
    let f = solution('react/03', 'homework');
    f = swap(swap(swap(f, 'src/App.tsx', '>−</button>', '> - </button>'), 'src/App.tsx', '<main>', '<main className="shop"><section>'), 'src/App.tsx', '</main>', '</section></main>');
    await all('react/03', 'homework', swap(f, 'src/App.tsx', '" × "', '" x "'));
    f = swap(solution('react/02', 'homework'), 'src/components/PriceTag.tsx', '{price} сом {oldPrice && <s>{oldPrice}</s>}', '{price} сом{oldPrice ? <s>{oldPrice}</s> : null}');
    await all('react/02', 'homework', f);
    // кнопка «✕» перед названием, название без span — кроме шага 2 урока 04 его ТЗ не требует
    f = swap(solution('react/04', 'homework'), 'src/App.tsx', `<span>{product.title} — {product.price} сом</span>
      <button onClick={() => onRemove(product.id)}>✕</button>`, `<button onClick={() => onRemove(product.id)}>✕</button>
      <b>{product.title} - {product.price} сом</b>`);
    await all('react/04', 'homework', f);
    // звёздочка перед названием и без класса
    f = solution('react/14', 'homework');
    const star = f['src/App.tsx'].match(/\n\s*<button className="star"[^\n]*/)[0];
    f = swap(swap(f, 'src/App.tsx', star, ''), 'src/App.tsx', '<li key={p.id}>', '<li key={p.id}>' + star.replace(' className="star"', ''));
    await all('react/14', 'homework', f);
    // другой порядок ссылок в шапке, форма с подсказками в полях вместо подписей
    f = solution('react/08', 'homework');
    f = swap(swap(f, 'src/App.tsx', '          <NavLink to="/about">О проекте</NavLink>\n', ''), 'src/App.tsx', '<NavLink to="/favorites">', '<NavLink to="/about">О проекте</NavLink>\n<NavLink to="/favorites">');
    f['src/App.tsx'] = f['src/App.tsx'].replace(/<label>\s*(Название|Год|Жанр|Рейтинг)/g, '<div>').replace(/<\/label>/g, '</div>');
    await all('react/08', 'homework', f);
    // solo: поля и диалог без классов, которых нет в ТЗ; Escape слушает document
    await all('react/16', 'solo', swap(solution('react/16', 'solo'), 'src/App.tsx', '<input className="edit"', '<input'));
    f = swap(solution('react/17', 'solo'), 'src/features/habits/RenameForm.tsx', ' className="rename"', '');
    await all('react/17', 'solo', swap(swap(f, 'src/shared/ConfirmDialog.tsx', ' className="overlay"', ''), 'src/shared/ConfirmDialog.tsx', ' className="modal"', ''));
    f = solution('react/14', 'solo');
    await all('react/14', 'solo', { ...f, 'src/ConfirmDialog.tsx': f['src/ConfirmDialog.tsx'].replaceAll('window.', 'document.') });
    // 02.01: у выключенной кнопки своя надпись, значок перед «В корзину»; в блоке с описанием ещё и название товара
    const cart = '<button disabled={cart.includes(product)} onClick={() => onAdd(product)}>В корзину</button>';
    await all('react/07', 'homework', swap(solution('react/07', 'homework'), 'src/App.tsx', cart, cart.replace('>В корзину<', '>{cart.includes(product) ? "Уже в корзине" : "🛒 В корзину"}<')));
    await all('react/05', 'homework', swap(solution('react/05', 'homework'), 'src/App.tsx', '<div className="details">{details}</div>', '<div className="details"><h2>Товар</h2>Описание: {details}</div>'));
    // StrictMode и сданный целиком урок с папками частей
    f = swap(swap(solution('react/05', 'homework'), 'src/main.tsx', '<App />', '<StrictMode><App /></StrictMode>'), 'src/main.tsx', 'import App', 'import { StrictMode } from "react";\nimport App');
    await all('react/05', 'homework', { ...Object.fromEntries(Object.entries(f).map(([k, v]) => ['05/homework/' + k, v])), '05/joint/src/App.tsx': 'export default 1' });
  });

  test('React #7: кнопка не выключается или её нет: шаг 7 не сделан, ошибки проверки по-английски ученик не видит', async () => {
    const f = solution('react/07', 'homework');
    for (const [from, to] of [['disabled={cart.includes(product)} ', ''], ['>В корзину</button>', '>Купить</button>']]) {
      const r = await run('react/07', 'homework', swap(f, 'src/App.tsx', from, to));
      assert.equal(r.steps.find((s) => s.n === 7).state, 'bad');
      assert.doesNotMatch(JSON.stringify(r), /Cannot read|undefined/);
    }
  });
}
