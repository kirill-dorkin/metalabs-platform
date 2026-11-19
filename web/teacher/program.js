// Кабинет · программа группы и аналитика: линия прогресса по направлениям, место в программе, темп и прогноз,
// присутствие и тесты по занятиям, кому нужно внимание. Данные — /api/teacher/groups/<id>/analytics и /groups-overview.
import { esc } from '/app/core.js';
import { slots } from '/app/today.js';

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const dateShort = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
const dateLong = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
const SOURCE = { meeting: 'проведён трансляцией', nobroadcast: 'проведён без трансляции', start: 'пройден до платформы', manual: 'отмечен вручную' };

// Список уроков курса для выбора «группа сейчас на уроке…» (по направлениям)
export function lessonOptions(selected = '') {
  const C = window.COURSE;
  if (!C) return '';
  return C.tracks.map((t) => `<optgroup label="${esc(t.name)}">${t.lessons.filter((l) => !l.exam).map((l) => {
    const id = t.id + '/' + String(l.n).padStart(2, '0');
    return `<option value="${id}"${id === selected ? ' selected' : ''}>${esc((t.prefix || t.name) + ' #' + l.n + '. ' + l.title)}</option>`;
  }).join('')}</optgroup>`).join('');
}

// Линия программы: строка на направление, клетка на урок (пройден / следующий / впереди)
export function programLine(p, gid) {
  return `<div class="pg-lines">${p.tracks.map((t) => `<div class="pg-line pg-${t.status}" style="--tc:${t.color}">
    <div class="pg-name"><b>${esc(t.short)}</b><span>${t.done} из ${t.total}</span></div>
    <div class="pg-cells">${t.lessons.map((l) => {
      const next = t.next && t.next.id === l.id && t.status === 'open';
      const tip = `${t.prefix} #${l.n}. ${l.title} — ${l.done ? (SOURCE[l.source] || 'пройден') + (l.date ? ', ' + dateLong(l.date) : '') : next ? 'следующий урок группы' : t.status === 'locked' ? 'направление ещё не начато' : 'впереди'}`;
      return `<a class="pg-cell${l.done ? ' done' : ''}${next ? ' next' : ''}${l.source === 'start' ? ' before' : ''}" href="#/l/${l.id}?g=${gid}" title="${esc(tip)}" aria-label="${esc(tip)}">${next ? l.n : ''}</a>`;
    }).join('')}</div>
    <div class="pg-state">${t.status === 'done' ? 'пройдено' : t.status === 'locked' ? 'не начато' : t.next ? 'дальше #' + t.next.n : ''}</div>
  </div>`).join('')}</div>`;
}

// Место группы в программе ещё не задано — без этого уроки группе не вести
export function programSetup(g) {
  return `<section class="card pg-setup" id="pgSetup">
    <span class="eyebrow" style="margin:0 0 6px">Первый шаг</span>
    <h3>Где ${esc(g.title)} сейчас в программе?</h3>
    <p class="note" style="margin:6px 0 14px">Выберите урок, который у группы <b>следующий</b>. Всё, что раньше по курсу, будет отмечено пройденным. Дальше уроки отмечаются сами — по трансляции урока для группы. Пока место не задано, ссылки уроков и трансляции для этой группы не создаются: так группа не получит не тот урок.</p>
    <form class="row" id="pgPosForm" style="align-items:flex-end;gap:12px">
      <label class="field" style="flex:1;min-width:260px;margin:0"><span>Следующий урок группы</span><select class="input" name="position" required><option value="">— выберите урок —</option>${lessonOptions()}</select></label>
      <button class="action">Сохранить место</button>
    </form>
    <div class="error hidden" id="pgErr"></div>
  </section>`;
}

const bar = (v, max = 100) => Math.max(0, Math.min(100, Math.round((v / max) * 100)));

// Столбики по занятиям / урокам: один ряд, без легенды (заголовок называет величину); число — по наведению
function bars(items, { threshold = null, empty }) {
  if (!items.length) return `<p class="note">${empty}</p>`;
  return `<div class="pg-bars" style="--n:${items.length}">
    ${threshold !== null ? `<i class="pg-th" style="bottom:${threshold}%" title="Порог: ${threshold}%"><span>${threshold}%</span></i>` : ''}
    ${items.map((x) => `<a class="pg-bar${x.warn ? ' warn' : ''}" href="${x.href}" aria-label="${esc(x.tip)}"><span class="pg-tip">${esc(x.tip)}</span><b style="height:${x.value === null ? 0 : Math.max(2, bar(x.value))}%"></b><em>${esc(x.label)}</em></a>`).join('')}
  </div>`;
}

// Темп словами: по факту (за сколько недель) или по расписанию, пока данных платформы мало
function paceText(p) {
  if (p.basis === 'schedule') return `уроков в неделю — по расписанию: на платформе данных пока меньше 2 недель`;
  if (!p.perWeek) return 'уроков на платформе за 4 недели не было';
  const w = Math.min(4, Math.max(1, Math.round(p.weeks || 4)));
  return `уроков в неделю — по факту за ${w} ${plural(w, 'неделю', 'недели', 'недель')}${p.planned && p.perWeek < p.planned * 0.75 ? ` · по расписанию ${p.planned}` : ''}`;
}

// Карточка аналитики группы (присутствие, «уроки пройдены» и «нужно внимание» — цифрами сверху страницы группы)
export function analyticsCard(a) {
  const g = a.group, p = a.program, f = a.forecast;
  const next = p.current;
  const kpi = (label, value, sub = '', cls = '') => `<div class="kpi pg-kpi"><span>${label}</span><b class="${cls}">${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const nextHtml = next.length
    ? next.map((c) => `<a class="pg-next" href="#/l/${c.id}?g=${g.id}" style="--tc:${c.color}"><small>Следующий урок</small><b>${esc(c.name)}</b><span>${esc(c.title)}</span><i>Страница урока →</i></a>`).join('')
    : '<div class="pg-next"><small>Программа</small><b>Все уроки курса пройдены</b></div>';
  const meet = a.attendance.meetings.map((m) => ({
    value: m.percent, label: dateShort(m.date), href: `#/l/${m.lesson}?g=${g.id}`, warn: m.percent !== null && m.percent < a.attendance.threshold,
    tip: `${dateLong(m.date)} · ${m.name}: пришли ${m.here} из ${m.expected} (${m.percent ?? 0}%)`,
  }));
  const tests = a.tests.lessons.map((l) => ({
    value: l.percent, label: l.name.replace(/^.* #/, '#'), href: `#/l/${l.id}?g=${g.id}`, warn: l.percent !== null && l.percent < 60,
    tip: `${l.name}. ${l.title}: урок прошли ${l.passed} из ${l.total}${l.avg !== null ? ` · тест в среднем ${l.avg}%` : ''}`,
  }));
  return `<section class="card pg-card" id="pgCard">
    <div class="gp-card-head"><h3>Программа и аналитика</h3><span class="muted small">${p.done} из ${p.total} уроков курса · ${p.blocks.filter((b) => b.complete).length} из ${p.blocks.length} блоков</span></div>
    <div class="pg-top">
      <div class="pg-nexts">${nextHtml}</div>
      <div class="kpis pg-kpis">
        ${kpi('Темп', a.pace.perWeek ? `${String(a.pace.perWeek).replace('.', ',')}` : '—', paceText(a.pace))}
        ${kpi(f ? 'Блок ' + f.block + (f.title ? ' · ' + esc(f.title) : '') : 'Программа', f ? `${f.left}` : '✓', f ? `${plural(f.left, 'урок остался', 'урока осталось', 'уроков осталось')}${f.date ? ` · закончим ≈ ${dateLong(f.date)}` : ''}` : 'все блоки пройдены')}
      </div>
    </div>
    ${programLine(p, g.id)}
    <p class="note pg-legend"><i class="pg-cell done"></i> проведён на платформе <i class="pg-cell done before"></i> пройден до платформы <i class="pg-cell next"></i> следующий <i class="pg-cell"></i> впереди · клетка открывает страницу урока для этой группы</p>
    ${meet.length || tests.length ? `<div class="pg-charts">
      <div><h4>Присутствие по занятиям, %</h4>${bars(meet, { threshold: a.attendance.threshold, empty: 'Появится после первых занятий по ссылкам уроков группы.' })}</div>
      <div><h4>Урок прошли, % группы</h4>${bars(tests, { empty: 'Появится, когда группа пройдёт тесты уроков, проведённых на платформе.' })}</div>
    </div>` : '<p class="note">Графики присутствия и тестов появятся после первых занятий группы на платформе.</p>'}
    ${a.tests.weak.length ? `<div class="pg-lists">
      <div><h4>Слабые темы</h4><ul class="pg-att">${a.tests.weak.map((l) => `<li><a href="#/l/${l.id}?g=${g.id}"><b>${esc(l.name)}</b></a><span>${esc(l.title)} — урок прошли ${l.passed} из ${l.total}${l.avg !== null ? `, тест в среднем ${l.avg}%` : ''}</span></li>`).join('')}</ul><p class="note">Вопросы из этих уроков попадут в «Возврат к прошлым темам» на странице следующего урока.</p></div>
    </div>` : ''}
    ${editHtml(g, p)}
  </section>`;
}

// Правка программы — только осознанно (свёрнуто, с подтверждением)
function editHtml(g, p) {
  const first = p.current[0]?.id || '';
  return `<details class="lp-more pg-edit"><summary>Поправить место в программе</summary>
    <p class="note" style="margin-top:10px">Нужно, только если группа шла не по порядку или урок провели без платформы. Обычные уроки отмечаются сами — по трансляции для группы.</p>
    ${p.current.map((c) => `<div class="pg-edit-row"><span>${esc(c.name)} провели без трансляции?</span><button type="button" class="action ghost" data-pgdone="${c.id}" data-name="${esc(c.name)}">Отметить проведённым</button></div>`).join('')}
    <form class="row" id="pgPosForm" style="align-items:flex-end;gap:12px;margin-top:12px">
      <label class="field" style="flex:1;min-width:260px;margin:0"><span>Следующий урок группы — всё раньше по курсу пройдено</span><select class="input" name="position">${lessonOptions(first)}</select></label>
      <button class="action secondary">Перенести группу</button>
    </form>
    <form class="row pg-track-form" id="pgTrackForm" style="align-items:flex-end;gap:12px;margin-top:12px">
      <label class="field" style="margin:0"><span>Направление</span><select class="input" name="track">${p.tracks.map((t) => `<option value="${t.id}" data-total="${t.total}" data-done="${t.done}">${esc(t.name)} — сейчас ${t.done} из ${t.total}</option>`).join('')}</select></label>
      <label class="field" style="margin:0;width:150px"><span>Пройдено уроков</span><input class="input" name="count" type="number" min="0" value="${p.tracks[0].done}"></label>
      <button class="action secondary">Сохранить</button>
    </form>
    <div class="error hidden" id="pgErr"></div>
  </details>`;
}

// Карточка группы в списке групп: где группа, темп, присутствие, тесты, внимание
// Карточка группы в «Группах» (20.11, по исследованиям: одинаковые поля на одних местах — группы сравниваются взглядом;
// каждая строка отвечает на вопрос — когда и что, где в программе, как идёт, есть ли проблема; вся карточка нажимается;
// кнопка — только «▶ Начать урок», когда пара скоро; без цвета группы — цвет занят направлениями и состояниями)
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
export function overviewCard(x, now = Date.now()) {
  const c = x.current[0];
  const slot = slots(x.schedule, now).find((t) => t + 30 * 60_000 > now && !(x.meeting && new Date(x.meeting.startedAt).toDateString() === new Date(t).toDateString()));
  const when = slot ? (new Date(slot).toDateString() === new Date(now).toDateString() ? 'сегодня' : WD[new Date(slot).getDay()]) + ' ' + new Date(slot).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';
  const soon = slot && slot - now <= 60 * 60_000;
  const open = x.tracks.find((t) => t.status === 'open');
  const pct = (v) => (v !== null && v !== undefined ? v + '%' : '—');
  return `<article class="card gp-card gc">
    <a class="gc-link" href="#/groups/${x.id}" aria-label="Открыть ${esc(x.title)}"></a>
    <div class="gc-head"><h2>${esc(x.title)}</h2><span class="muted small">${x.count} ${plural(x.count, 'ученик', 'ученика', 'учеников')}${x.online ? ` · онлайн ${x.online}` : ''}</span></div>
    ${!x.set ? `<div class="callout orange">Место в программе не задано — уроки этой группе пока не вести. <a class="gc-act text-btn" href="#/groups/${x.id}?tab=settings">Указать →</a></div>` : `
    <div class="gc-row"><small>Следующий урок</small>${c ? `<b>${when ? esc(when) + ' · ' : ''}${esc(c.name)}. ${esc(c.title)}</b>${when ? '' : '<span class="muted small">расписание пар не задано</span>'}` : '<b>Курс пройден</b>'}</div>
    <div class="gc-row"><small>Программа</small><div class="pg-ov-track" aria-label="Программа: ${x.done} из ${x.total} уроков">${x.tracks.map((t) => `<i style="--tc:${t.color};flex:${t.total}" class="${t.status}" title="${esc(t.name)}: ${t.done} из ${t.total}"><b style="width:${bar(t.done, t.total)}%"></b></i>`).join('')}</div><span class="muted small">${open ? `${esc(open.name)}: ${open.done} из ${open.total}` : `${x.done} из ${x.total} уроков`}</span></div>
    <div class="gc-kpis"><span><b class="${x.presence !== null && x.presence < 75 ? 'pg-low' : ''}">${pct(x.presence)}</b>присутствие</span><span><b class="${x.passRate !== null && x.passRate < 60 ? 'pg-low' : ''}">${pct(x.passRate)}</b>уроки пройдены</span></div>
    ${x.attention ? `<a class="gc-act gc-care" href="#/groups/${x.id}?tab=progress&box=careCard">Нужно внимание: ${x.attention} →</a>` : ''}
    ${soon && c ? `<a class="gc-act action" href="#/l/${c.id}?g=${x.id}">▶ Начать урок</a>` : ''}`}
  </article>`;
}

// Обработчики правки программы на странице группы. after() — перерисовать страницу
export function bindProgram(root, gid, { api, toast, confirmDialog, after }) {
  const err = (m) => { const e = root.querySelector('#pgErr'); if (e) { e.textContent = m; e.classList.remove('hidden'); } };
  const nameOf = (id) => { const o = root.querySelector(`#pgPosForm option[value="${id}"]`); return o ? o.textContent : id; };
  root.querySelector('#pgPosForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = e.target.position.value;
    if (!id) { err('Выберите урок'); return; }
    if (!(await confirmDialog({ title: 'Следующий урок группы — ' + nameOf(id).replace(/\..*$/, '') + '?', text: `<p class="note">Всё, что раньше по курсу, будет отмечено пройденным, а этот урок и дальше — нет. Проведённые трансляции позже этого изменения снова будут засчитываться сами.</p>`, ok: 'Сохранить' }))) return;
    try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { position: id } }); toast('Место в программе сохранено'); after(); } catch (ex) { err(ex.message); }
  });
  const tf = root.querySelector('#pgTrackForm');
  tf?.track.addEventListener('change', () => { tf.count.value = tf.track.selectedOptions[0].dataset.done; tf.count.max = tf.track.selectedOptions[0].dataset.total; });
  tf?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = tf.track.selectedOptions[0];
    if (!(await confirmDialog({ title: `${o.textContent.replace(/ — .*$/, '')}: пройдено ${tf.count.value} из ${o.dataset.total}?`, text: '<p class="note">Сейчас: ' + esc(o.dataset.done) + '. Уроки с 1 по ' + esc(tf.count.value) + ' будут отмечены пройденными, остальные — нет.</p>', ok: 'Сохранить' }))) return;
    try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { track: tf.track.value, count: Number(tf.count.value) } }); toast('Сохранено'); after(); } catch (ex) { err(ex.message); }
  });
  root.querySelectorAll('[data-pgdone]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmDialog({ title: `${b.dataset.name} провели без трансляции?`, text: '<p class="note">Урок будет отмечен проведённым сегодня, следующим станет урок после него. Посещаемость за это занятие не записана — её вели вне платформы.</p>', ok: 'Отметить проведённым' }))) return;
    try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { done: b.dataset.pgdone } }); toast(b.dataset.name + ' — проведён'); after(); } catch (ex) { err(ex.message); }
  }));
}
