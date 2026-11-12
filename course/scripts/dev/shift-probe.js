// Проверка «ничего не двигается при нажатии»: для каждого слайда нажимает интерактивные элементы
// и сравнивает положение блоков до и после. Запуск в странице курса (localhost:3180).
window.__shift = async function (lesson, from = 1, to = 99, theme = 'light') {
  const SKIP = new Set(['next-slide', 'print', 'timer', 'timer-reset', 'goto']);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = [];
  const f = document.createElement('iframe');
  f.style.cssText = 'width:1920px;height:1080px;position:fixed;left:-4000px;top:0';
  document.body.appendChild(f);
  const snap = (d) => {
    const stage = d.querySelector('#stage') || d.querySelector('.stage') || d.body;
    const seen = {}, map = {};
    for (const el of stage.querySelectorAll('*')) {
      const cs = d.defaultView.getComputedStyle(el);
      if (cs.display.startsWith('inline') || cs.display === 'none' || cs.position === 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 30 || r.height < 14) continue;
      if (el.closest('[data-action]') && !el.matches('[data-action]')) continue;
      const k = el.tagName + '.' + [...el.classList].filter((c) => !/^(on|open|active|lit|dim|hit|correct|wrong|done|now|sel|cur|ok|no|new|changed|warn|fail|pass|instant|empty|off|err|error|good|bad|yes|skip|wait|drop|fresh|go|stop|idle|past|future|here|live|ready|busy)$/.test(c) && !/^ty-|active|picked|shown/.test(c)).join('.');
      // строчные кусочки текста (код в тексте, термин, жирное) двигаются вместе с текстом — их не считаем
      if (/^(CODE\.ic|SPAN\.term|SPAN\.ty|B\.|I\.|EM\.|STRONG\.|SPAN\.)/.test(k) ) continue;
      seen[k] = (seen[k] || 0) + 1;
      map[k + '#' + seen[k]] = [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
    }
    return map;
  };
  const diff = (a, b) => {
    const moved = [];
    for (const k of Object.keys(a)) {
      if (!b[k]) continue;
      const [x1, y1, w1, h1] = a[k], [x2, y2, w2, h2] = b[k];
      // сдвиг = верх уехал, или уехали оба края (левый и правый). Рост самого блока без сдвига соседей — не сдвиг
      if (Math.abs(y1 - y2) > 2 || (Math.abs(x1 - x2) > 2 && Math.abs((x1 + w1) - (x2 + w2)) > 2))
        moved.push(`${k} ${Math.abs(y1 - y2) > 2 ? 'y' + (y2 - y1) : ''}${Math.abs(x1 - x2) > 2 ? ' x' + (x2 - x1) : ''}${Math.abs(h1 - h2) > 2 ? ' h' + (h2 - h1) : ''}${Math.abs(w1 - w2) > 2 ? ' w' + (w2 - w1) : ''}`);
    }
    return moved;
  };
  for (let n = from; n <= to; n++) {
    f.src = `/${lesson}/?theme=${theme}&x=${Math.random()}#${n}`;
    await new Promise((r) => (f.onload = r));
    await sleep(900);
    const d = f.contentDocument;
    const label = d.querySelector('.stage-tag, .tag, .eyebrow')?.textContent?.trim() || '';
    if (!d.querySelector('[data-action]') && n > 40) break;
    const acts = () => [...d.querySelectorAll('[data-action]')].filter((b) => !SKIP.has(b.dataset.action) && b.offsetParent);
    const count = acts().length;
    if (!count) { if (!d.querySelector('.answer-option, .stage, #stage')) break; continue; }
    const plan = [];
    for (let i = 0; i < count; i++) plan.push(i);
    for (const i of plan) {
      const list = acts();
      const b = list[i];
      if (!b || b.disabled) continue;
      const name = b.dataset.action + (b.dataset.value !== undefined ? '=' + b.dataset.value : '');
      const before = snap(d);
      b.click();
      await sleep(250);
      const moved = diff(before, snap(d));
      if (moved.length) out.push(`#${n} ${label} · ${name}: ${moved.slice(0, 4).join(' | ')}${moved.length > 4 ? ` (+${moved.length - 4})` : ''}`);
    }
    // шаги: пройти до конца
    for (let s = 0; s < 12; s++) {
      const nx = d.querySelector('[data-action="next-step"]');
      if (!nx || nx.disabled) break;
      const before = snap(d); nx.click(); await sleep(250);
      const moved = diff(before, snap(d));
      if (moved.length) out.push(`#${n} ${label} · next-step ${s + 1}: ${moved.slice(0, 4).join(' | ')}${moved.length > 4 ? ` (+${moved.length - 4})` : ''}`);
    }
    if (d.title === '' && n > 30) break;
  }
  f.remove();
  return out;
};
