// MetaLabs · подсказки «что здесь и зачем» (15.11, просьба Кирилла: «открыл — и сразу понял, что для чего»).
// На каждой странице — 3–5 коротких шагов: подсвечено место, рядом одна-две фразы «зачем это». Показываются один раз
// (помним в браузере), снова — кнопкой «?» в шапке. Почему так: длинные обучалки пропускают, а короткие подсказки
// у самого элемента и повтор по запросу понимают лучше (SPEC.md §7.9).
//
// setTour(ключ, шаги)  — страница говорит, какие у неё подсказки; при первом открытии они покажутся сами.
// showTour()           — показать подсказки текущей страницы (кнопка «?»).
// Шаг: { el: 'css-селектор' | null, title, text }. Шаги, чьих элементов на странице нет или их не видно, пропускаются.

const CSS = `.tour{position:fixed;inset:0;z-index:2147483000;font:14px/1.5 Inter,system-ui,sans-serif}
.tour-hole{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(6,7,9,.72),0 0 0 2px var(--ml-brand-dual-dark);transition:all .2s ease;pointer-events:none}
.tour.track .tour-hole,.tour.track .tour-tip{transition:none} /* за элементом рамка идёт сразу; плавно — только переход к следующей подсказке */
.tour.center .tour-hole{top:50%;left:50%;width:0;height:0;box-shadow:0 0 0 9999px rgba(6,7,9,.72)}
.tour-tip{position:fixed;display:flex;flex-direction:column;gap:6px;padding:16px 18px;border-radius:16px;background:#17191e;color:#f2f3f5;box-shadow:0 18px 50px rgba(0,0,0,.55);border:1px solid #2b2e36;transition:top .2s ease,left .2s ease}
.tour.center .tour-tip{top:50%;left:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 24px))}
.tour-n{font:600 11px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--ml-brand-dual-dark)}
.tour-tip b{font:700 17px 'Space Grotesk',Inter,sans-serif;letter-spacing:-.01em}
.tour-tip p{margin:0;color:#c9ccd4}
.tour-tip p em{font-style:normal;color:#f2f3f5;font-weight:600}
.tour-acts{display:flex;align-items:center;gap:8px;margin-top:8px}
.tour-acts span{flex:1}
.tour-acts button{font:600 13px Inter,system-ui,sans-serif;border-radius:10px;padding:8px 14px;cursor:pointer;border:1px solid #2b2e36;background:#1f2229;color:#f2f3f5}
.tour-acts .tour-next{background:var(--ml-brand);border-color:var(--ml-brand);color:var(--ml-on-brand)}
.tour-acts .tour-skip{background:none;border-color:transparent;color:#a3a7b3;padding-left:0}
.tour-acts button:focus-visible{outline:2px solid var(--ml-brand-dual-dark);outline-offset:2px}
/* светлая тема (29.11, Кирилл: «подсказки не подстраиваются под тему»): класс light у <html> (кабинет) или <body> (презентация) */
.light .tour-hole{box-shadow:0 0 0 9999px rgba(23,23,28,.45),0 0 0 2px var(--ml-brand-dual-light)}
.light .tour.center .tour-hole,.light.tour.center .tour-hole{box-shadow:0 0 0 9999px rgba(23,23,28,.45)}
.light .tour-tip{background:#fff;color:#17171c;border-color:#e2e2e8;box-shadow:0 18px 50px rgba(23,23,28,.18)}
.light .tour-n{color:var(--ml-brand-dual-light)}
.light .tour-tip p{color:#45454f}
.light .tour-tip p em{color:#17171c}
.light .tour-acts button{background:#f4f4f7;border-color:#e2e2e8;color:#17171c}
.light .tour-acts .tour-next{background:var(--ml-brand-dual-light);border-color:var(--ml-brand-dual-light);color:#fff}
.light .tour-acts .tour-skip{background:none;border-color:transparent;color:#5c5c68}`;
(() => { if (document.getElementById('tourCss')) return; const st = document.createElement('style'); st.id = 'tourCss'; st.textContent = CSS; document.head.append(st); })();

const SEEN = 'ml_tour_seen';
let current = null, autoTimer = 0, box = null;

const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch { return {}; } };
const markSeen = (k) => { try { const s = seen(); s[k] = Date.now(); localStorage.setItem(SEEN, JSON.stringify(s)); } catch { /* без памяти — покажется ещё раз */ } };
const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ready() — можно ли показывать сейчас (у ученика: окно входа закрыто); нет — ждём, проверяя раз в секунду, до 2 минут
export function setTour(key, steps, { auto = true, delay = 700, ready = null } = {}) {
  current = { key, steps };
  clearTimeout(autoTimer);
  document.querySelectorAll('[data-help]').forEach((b) => { b.hidden = false; });
  if (!auto || window.ML_TOUR_OFF || seen()[key]) return;
  let tries = 0;
  const tick = () => {
    if (!current || current.key !== key || box) return;
    if (ready && !ready()) { if (++tries < 120) autoTimer = setTimeout(tick, 1000); return; }
    showTour();
  };
  autoTimer = setTimeout(tick, delay);
}

export function showTour() {
  if (!current) return false;
  const steps = current.steps.filter((s) => !s.el || visible(document.querySelector(s.el)));
  if (!steps.length) return false;
  close();
  const key = current.key, from = document.activeElement;
  let i = 0;
  box = document.createElement('div');
  box.className = 'tour';
  box.innerHTML = '<div class="tour-hole"></div><div class="tour-tip" role="dialog" aria-modal="true" aria-labelledby="tourT"><small class="tour-n"></small><b id="tourT"></b><p></p><div class="tour-acts"><button type="button" class="tour-skip">Закрыть</button><span></span><button type="button" class="tour-back">Назад</button><button type="button" class="tour-next">Дальше</button></div></div>';
  document.body.append(box);
  document.body.classList.add('tour-on'); // страница может держать на это время видимым то, что обычно прячется (панель презентации)
  const hole = box.querySelector('.tour-hole'), tip = box.querySelector('.tour-tip');
  const finish = () => { markSeen(key); close(); };
  // 29.11 (Кирилл: «при скролле я могу смещать подсказки»): рамка ставится по месту элемента, поэтому пока подсказка открыта, страница
  // не прокручивается (колесо, палец, клавиши — см. lock ниже); элемент выезжает в центр только при смене шага, а рамку и пузырь
  // пересчитываем при любом изменении экрана: другой размер окна, поворот телефона, догрузилась картинка, прокрутка внутри блока
  let el = null, ro = null;
  const layout = () => {
    if (!box || !el) return;
    const r = el.getBoundingClientRect(), pad = 6;
    hole.style.cssText = `top:${r.top - pad}px;left:${r.left - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const tw = Math.min(360, innerWidth - 24);
    tip.style.cssText = `top:0;left:0;width:${tw}px;visibility:hidden`; // сначала ширина — потом настоящая высота пузыря
    const th = tip.offsetHeight || 170;
    const below = r.bottom + 14 + th < innerHeight;
    const top = below ? r.bottom + 14 : Math.max(12, r.top - 14 - th);
    const left = Math.max(12, Math.min(innerWidth - tw - 12, r.left + r.width / 2 - tw / 2));
    // высокая цель (панель пояснения): ни под ней, ни над ней места нет, пузырь лёг бы на текст, о котором говорит (02.01). Встаёт сбоку
    const side = !below && r.top - 14 - th < 12 && (r.left - 14 - tw >= 12 ? r.left - 14 - tw : r.right + 14 + tw <= innerWidth - 12 ? r.right + 14 : 0);
    tip.style.cssText = side ? `top:${Math.max(12, Math.min(innerHeight - th - 12, r.top))}px;left:${side}px;width:${tw}px` : `top:${top}px;left:${left}px;width:${tw}px`;
  };
  const place = () => {
    const s = steps[i];
    el = s.el && document.querySelector(s.el);
    tip.querySelector('.tour-n').textContent = steps.length > 1 ? `Подсказка ${i + 1} из ${steps.length}` : 'Подсказка';
    tip.querySelector('b').textContent = s.title;
    tip.querySelector('p').innerHTML = esc(s.text).replace(/«([^»]+)»/g, '«<em>$1</em>»');
    tip.querySelector('.tour-back').hidden = i === 0;
    tip.querySelector('.tour-next').textContent = i === steps.length - 1 ? 'Понятно' : 'Дальше';
    ro?.disconnect(); ro = null;
    if (!el) { box.classList.add('center'); hole.style.cssText = ''; tip.style.cssText = ''; return; }
    box.classList.remove('center', 'track');
    unlock(); el.scrollIntoView({ block: 'center', behavior: 'instant' }); lock(); // прокрутку к элементу делаем сами, ученику — нет
    layout();
    if (window.ResizeObserver) { ro = new ResizeObserver(() => frame()); ro.observe(el); ro.observe(document.body); } // body: страница догрузилась выше, элемент сдвинулся
  };
  let raf = 0;
  const frame = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { box?.classList.add('track'); layout(); }); };
  // блокировка прокрутки страницы: полоса прокрутки не пропадает рывком — на её место отступ той же ширины
  const html = document.documentElement, was = { h: html.style.overflow, b: document.body.style.overflow, p: document.body.style.paddingRight };
  const lock = () => { const bar = innerWidth - html.clientWidth; html.style.overflow = 'hidden'; if (bar > 0) document.body.style.paddingRight = bar + 'px'; };
  const unlock = () => { html.style.overflow = was.h; document.body.style.paddingRight = was.p; };
  const stop = (e) => { if (!e.target.closest?.('.tour-tip')) e.preventDefault(); }; // внутри пузыря прокрутка текста можно
  box.addEventListener('wheel', stop, { passive: false });
  box.addEventListener('touchmove', stop, { passive: false });
  box._unlock = () => { unlock(); document.body.style.overflow = was.b; ro?.disconnect(); cancelAnimationFrame(raf); };
  box._frame = frame;
  box._from = from;
  const go = (d) => { i += d; if (i >= steps.length) return finish(); i = Math.max(0, i); place(); if (!tip.contains(document.activeElement)) next.focus(); }; // «Назад» спряталась вместе с рамкой фокуса
  const next = tip.querySelector('.tour-next');
  next.onclick = () => go(1);
  tip.querySelector('.tour-back').onclick = () => go(-1);
  tip.querySelector('.tour-skip').onclick = finish;
  box.addEventListener('click', (e) => { if (e.target === box || e.target === hole) finish(); });
  box._key = (e) => {
    e.stopPropagation(); // пока подсказка открыта, клавиши не для страницы под ней (02.01: Enter отвечал на вопрос теста)
    const on = e.target.closest?.('.tour-acts button');
    if (e.key === 'Escape') finish();
    else if (e.key === 'Tab') { // фокус ходит только по кнопкам подсказки
      e.preventDefault();
      const all = [...tip.querySelectorAll('button')].filter((b) => !b.hidden), at = all.indexOf(on);
      all[at < 0 ? all.length - 1 : (at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    } else if (on && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) on.click(); } // нажимается кнопка, на которой рамка
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') go(-1);
    else if (/^( |PageUp|PageDown|Home|End|ArrowUp|ArrowDown)$/.test(e.key) && !e.target.closest?.('input, textarea, [contenteditable]')) e.preventDefault(); // клавиши прокрутки страницы
  };
  document.addEventListener('keydown', box._key, true);
  addEventListener('resize', box._frame);
  addEventListener('animationend', box._frame, true); // страница ещё выезжала, когда рамку замерили
  addEventListener('scroll', box._frame, true); // прокрутка внутри блоков страницы (если до неё дошло) — рамка следует за элементом
  lock();
  place();
  const mine = box;
  requestAnimationFrame(() => { if (box === mine) box._frame(); }); // высота пузыря известна после первой отрисовки; закрыли раньше кадра — этих подсказок уже нет
  next.focus();
  return true;
}

export function closeTour() { close(); }
function close() {
  if (!box) return;
  document.removeEventListener('keydown', box._key, true);
  removeEventListener('resize', box._frame);
  removeEventListener('animationend', box._frame, true);
  removeEventListener('scroll', box._frame, true);
  box._unlock();
  const from = box._from;
  box.remove(); box = null;
  if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true }); // обратно туда, откуда открыли
  document.body.classList.remove('tour-on');
}
// уходим со страницы (другой раздел кабинета) — подсказки прошлой страницы не нужны
addEventListener('routechange', () => { clearTimeout(autoTimer); close(); current = null; document.querySelectorAll('[data-help]').forEach((b) => { b.hidden = true; }); });

window.mlTour = { set: setTour, show: showTour, close: closeTour };
