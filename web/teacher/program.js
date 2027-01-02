// Кабинет · программа группы: выбор урока, место группы в программе и его правка. Данные — /api/teacher/groups/<id>/program.
import { esc, once } from '/app/core.js';

// Список уроков курса для выбора «группа сейчас на уроке…» (по направлениям)
export function lessonOptions(selected = '') {
  const C = window.COURSE;
  if (!C) return '';
  return C.tracks.map((t) => `<optgroup label="${esc(t.name)}">${t.lessons.filter((l) => !l.exam).map((l) => {
    const id = t.id + '/' + String(l.n).padStart(2, '0');
    return `<option value="${id}"${id === selected ? ' selected' : ''}>${esc((t.prefix || t.name) + ' #' + l.n + '. ' + l.title)}</option>`;
  }).join('')}</optgroup>`).join('');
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

// Правка программы — только осознанно (свёрнуто, с подтверждением)
export function editHtml(g, p) {
  const first = p.current[0]?.id || '';
  return `${stretchHtml(p)}<details class="lp-more pg-edit"><summary>Поправить место в программе</summary>
    <p class="note" style="margin-top:10px">Нужно, только если группа шла не по порядку, урок провели без платформы или прошли две темы за одно занятие. Обычные уроки отмечаются сами — по трансляции для группы.</p>
    ${p.current.map((c) => `<div class="pg-edit-row"><span>${esc(c.name)} провели без платформы?</span><button type="button" class="action ghost" data-pgdone="${c.id}" data-name="${esc(c.name)}">Отметить проведённым</button></div>
      <div class="pg-edit-row"><span>${esc(c.name)} прошли на одном занятии с прошлым уроком?</span><button type="button" class="action ghost" data-pgdone="${c.id}" data-name="${esc(c.name)}" data-joined="1">Прошли вместе</button></div>`).join('')}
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

// Второй месяц HTML&CSS (27.11, Кирилл: «только в конце первого месяца первой группы становится ясно, будут ли её на 2 месяца
// растягивать»; docs/STANDARD.md §2.9): строка с одной кнопкой, пока HTML&CSS у группы не закончен; растянутой — что растянута
function stretchHtml(p) {
  const html = p.tracks.find((t) => t.id === 'html');
  if (!p.stretch?.add || !html || (!p.stretch.on && html.status === 'done')) return '';
  const started = html.lessons.some((l) => l.second && (l.done || l.minutes > 0));
  return `<div class="pg-edit-row" id="pgStretch"><span>${p.stretch.on ? `HTML&CSS растянут на второй месяц: уроки 14–${13 + p.stretch.add}` : 'Второй месяц HTML&CSS, если группу совмещают с той, что начала позже'}</span>`
    + (p.stretch.on ? (started ? '' : '<button type="button" class="action ghost" data-stretch="0">Убрать растяжку</button>') : '<button type="button" class="action secondary" data-stretch="1">Растянуть HTML&CSS</button>') + '</div>';
}

// Уроки по выбору группы (02.01, Кирилл: «сделай что бы учитель мог после прохождения выбрать какие доп уроки провести»;
// docs/UX.md §5з87). Видно, только когда программа пройдена. Ничего не выбрано: карточка раскрыта, это и есть следующее дело группы;
// выбрано: одна строка со счётом, раскрыть и поменять. Проведённый урок отмечен и не снимается
export function plusHtml(p) {
  const topics = window.COURSE_PLUS || [], on = p.plus?.on || [];
  if (!p.plus?.open && !on.length || !topics.length) return '';
  const held = new Set((p.tracks.find((t) => t.id === 'plus')?.lessons || []).filter((l) => l.done || l.minutes > 0).map((l) => l.id));
  const left = on.filter((id) => !held.has(id)).length;
  return `<details class="card lp-more pg-plus" id="pgPlus"${on.length ? '' : ' open'}><summary><b>Уроки по выбору</b> <span class="muted small">${on.length ? `выбрано ${on.length} из ${p.plus.max}${left ? '' : ', все проведены'}` : 'программа пройдена'}</span></summary>
    <p class="note">Решите вместе с группой, что разобрать ещё: до ${p.plus.max} уроков. Они пойдут в том порядке, в каком вы отмечаете темы.</p>
    <form id="pgPlusForm" data-on="${esc(on.join(' '))}" data-max="${p.plus.max}">
      ${topics.map((t) => `<fieldset data-topic="${esc(t.id)}"><legend>${esc(t.title)}</legend><p class="muted small">${esc(t.about)}</p>
        ${t.lessons.map((l) => `<label class="check-row"><input type="checkbox" name="plus" value="${esc(l.id)}"${on.includes(l.id) ? ' checked' : ''}${held.has(l.id) ? ' disabled' : ''}><span>${l.n}. ${esc(l.title)}${held.has(l.id) ? ' <span class="muted">проведён</span>' : ''}</span></label>`).join('')}</fieldset>`).join('')}
      <div class="pg-plus-end"><p role="status" id="pgPlusNow"></p><button class="action" disabled>Сохранить</button></div>
      <div class="error hidden" id="pgPlusErr"></div>
    </form></details>`;
}
function bindPlus(root, gid, { api, toast, after }) {
  const form = root.querySelector('#pgPlusForm');
  if (!form) return;
  const max = Number(form.dataset.max), was = form.dataset.on.split(' ').filter(Boolean), btn = form.querySelector('button'), err = form.querySelector('#pgPlusErr');
  const name = Object.fromEntries((window.COURSE_PLUS || []).flatMap((t) => t.lessons.map((l) => [l.id, l.name])));
  // порядок тем: как уже выбрано, затем как отмечают
  const sets = [...form.querySelectorAll('fieldset')], ids = (f) => [...f.querySelectorAll('input:checked')].map((i) => i.value);
  const order = sets.filter((f) => ids(f).length).sort((a, b) => was.indexOf(ids(a)[0]) - was.indexOf(ids(b)[0]));
  const list = () => order.flatMap(ids);
  const draw = () => {
    const now = list(), same = now.join(' ') === was.join(' ');
    form.querySelector('#pgPlusNow').innerHTML = `<b>${now.length} из ${max}</b>${now.length ? ' · ' + esc(now.map((id) => name[id]).join(', ')) : ''}${now.length > max ? ` · уберите ${now.length - max}` : ''}`;
    btn.disabled = same || now.length > max;
  };
  form.addEventListener('change', (e) => {
    const f = e.target.closest('fieldset'), all = [...f.querySelectorAll('input')], at = all.indexOf(e.target);
    // второй урок темы стоит на первом: отметка тянет все прежние, снятие убирает все следующие
    all.forEach((i, k) => { if (!i.disabled) i.checked = e.target.checked ? i.checked || k <= at : i.checked && k < at; });
    const k = order.indexOf(f), any = ids(f).length > 0;
    if (any && k < 0) order.push(f);
    if (!any && k >= 0) order.splice(k, 1);
    err.classList.add('hidden');
    draw();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    once(form, async () => { try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { plus: list() } }); toast('Уроки по выбору сохранены'); root.querySelector('#pgPlus').open = false; await after(); } catch (ex) { err.textContent = ex.message; err.classList.remove('hidden'); } });
  });
  draw();
  // страницу перерисовало другое действие: несохранённые галочки вернул keepWork, событий при этом нет
  setTimeout(() => { order.push(...sets.filter((f) => ids(f).length && !order.includes(f))); draw(); });
}

// Карточка группы в списке групп: где группа, темп, присутствие, тесты, внимание
// Обработчики правки программы на странице группы. after() — перерисовать страницу
export function bindProgram(root, gid, { api, toast, confirmDialog, after }) {
  const err = (m) => { const e = root.querySelector('#pgErr'); if (e) { e.textContent = m; e.classList.remove('hidden'); } };
  const nameOf = (id) => { const o = root.querySelector(`#pgPosForm option[value="${id}"]`); return o ? o.textContent : id; };
  root.querySelector('#pgPosForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = e.target.position.value;
    if (!id) { err('Выберите урок'); return; }
    if (!(await confirmDialog({ title: 'Следующий урок группы — ' + nameOf(id).replace(/\..*$/, '') + '?', text: `<p class="note">Всё, что раньше по курсу, будет отмечено пройденным, а этот урок и дальше — нет. Проведённые трансляции позже этого изменения снова будут засчитываться сами.</p>`, ok: 'Сохранить' }))) return;
    once(e.target, async () => { try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { position: id } }); toast('Место в программе сохранено'); await after(); } catch (ex) { err(ex.message); } });
  });
  const tf = root.querySelector('#pgTrackForm');
  tf?.track.addEventListener('change', () => { tf.count.value = tf.track.selectedOptions[0].dataset.done; tf.count.max = tf.track.selectedOptions[0].dataset.total; });
  tf?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const o = tf.track.selectedOptions[0];
    if (!(await confirmDialog({ title: `${o.textContent.replace(/ — .*$/, '')}: пройдено ${tf.count.value} из ${o.dataset.total}?`, text: '<p class="note">Сейчас: ' + esc(o.dataset.done) + '. Уроки с 1 по ' + esc(tf.count.value) + ' будут отмечены пройденными, остальные — нет.</p>', ok: 'Сохранить' }))) return;
    once(tf, async () => { try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { track: tf.track.value, count: Number(tf.count.value) } }); toast('Сохранено'); await after(); } catch (ex) { err(ex.message); } });
  });
  bindPlus(root, gid, { api, toast, after });
  root.querySelector('[data-stretch]')?.addEventListener('click', async (e) => {
    const on = e.currentTarget.dataset.stretch === '1';
    if (!(await confirmDialog(on
      ? { title: 'Растянуть HTML&CSS на второй месяц?', text: '<p class="note">После урока 13 у группы будут уроки 14–25: вторые занятия уроков 2–13 с дополнительными навыками. Курс группы станет длиннее на 12 занятий. Так делают, когда группу совмещают с группой, которая начала на месяц позже: тестирование 1 они пишут вместе.</p>', ok: 'Растянуть' }
      : { title: 'Убрать растяжку HTML&CSS?', text: '<p class="note">Уроков 14–25 у группы не будет: после урока 13 сразу тестирование 1.</p>', ok: 'Убрать' }))) return;
    try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: { stretch: on } }); toast(on ? 'HTML&CSS растянут на второй месяц' : 'Растяжка убрана'); after(); } catch (ex) { err(ex.message); }
  });
  root.querySelectorAll('[data-pgdone]').forEach((b) => b.addEventListener('click', async () => {
    const joined = !!b.dataset.joined; // две темы за одно занятие (14.12): засчитан занятием прошлого урока
    if (!(await confirmDialog(joined
      ? { title: `${b.dataset.name} прошли вместе с прошлым уроком?`, text: '<p class="note">Урок засчитается тем же занятием, что и прошлый урок: та же дата. Следующим станет урок после него.</p>', ok: 'Прошли вместе' }
      : { title: `${b.dataset.name} провели без платформы?`, text: '<p class="note">Урок будет отмечен проведённым сегодня, следующим станет урок после него. Посещаемость за это занятие не записана — её вели вне платформы.</p>', ok: 'Отметить проведённым' }))) return;
    try { await api('/api/teacher/groups/' + gid + '/program', { method: 'POST', body: joined ? { joined: b.dataset.pgdone } : { done: b.dataset.pgdone } }); toast(b.dataset.name + (joined ? ' — вместе с прошлым' : ' — проведён')); after(); } catch (ex) { err(ex.message); }
  }));
}
