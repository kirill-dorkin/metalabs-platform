// «Ближайшие занятия»: общий блок страницы группы у учителя (groups.js) и у менеджера (manager.js, с 27.12).
// base — адрес группы: /api/teacher/groups/<id> или /api/manager/groups/<id>
import { $, api, esc, toast } from '/app/core.js';

// Урок по id: «JavaScript #14» и полное название (из карты курса)
export function lessonName(id) {
  const own = window.COURSE_SECOND?.[id]; // второй месяц HTML&CSS и уроки по выбору: в карте курса их нет, имя своё («Docker #1», 02.01)
  if (own?.name) return { head: own.name, full: own.name + '. ' + own.title };
  const [tid, nn] = String(id).split('/');
  const t = (window.COURSE?.tracks || []).find((x) => x.id === tid);
  const l = t?.lessons.find((x) => x.n === Number(nn));
  const head = (t ? t.prefix || t.name : tid) + ' #' + Number(nn);
  return { head, full: l ? head + '. ' + l.title : head };
}

// «Ближайшие занятия» (22.11, docs/TZ.md 3.2): занятия группы на 2 недели — урок каждому по программе; отменить, перенести, вернуть.
// Время — по часам этого компьютера (как «Пары сегодня»: расписание задано по Бишкеку)
export async function loadSess(base, moving = null) {
  const box = $('#gSess');
  if (!box) return;
  let d;
  try { d = await api(base + '/sessions'); } catch (e) { if (box.closest('details')) { box.innerHTML = `<p class="muted">Занятия не загрузились: ${esc(e.message)}. Закройте и откройте блок ещё раз.</p>`; box.hidden = false; } return; }
  const now = Date.now();
  // перенесли дальше двух недель: в списке ближайших его ещё нет, но вернуть или отменить надо уметь (27.12)
  const far = d.changes.filter((c) => c.kind === 'move' && c.to > now && !d.sessions.some((x) => x.slot === c.slot)).map((c) => ({ at: c.to, slot: c.slot, moved: true, far: true }));
  const list = [...d.sessions, ...far, ...d.changes.filter((c) => c.kind === 'cancel' && c.slot > now).map((c) => ({ at: c.slot, slot: c.slot, off: true }))].sort((a, b) => a.at - b.at);
  // у учителя пустого блока нет; у менеджера это раскрытая строка: говорим, почему в ней пусто
  if (!list.length) { box.innerHTML = '<p class="muted">В ближайшие две недели занятий нет.</p>'; box.hidden = !box.closest('details'); return; }
  const when = (t) => new Date(t).toLocaleString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const form = (slot) => `<div class="ss-move"><input class="input" type="date" id="ssDate"><input class="input" type="time" id="ssTime" step="300"><button type="button" class="btn" id="ssSave" data-slot="${slot}">Перенести</button><button type="button" class="text-btn" id="ssCancelMove">Не переносить</button><p class="error" id="ssErr" hidden></p></div>`;
  box.innerHTML = '<h3 class="ss-h">Ближайшие занятия: перенести или отменить</h3><div class="ss-list">' + list.map((x) => `<div class="ss-row${x.off ? ' off' : ''}"><time>${esc(when(x.at))}</time>
    <span class="ss-l">${x.off ? 'отменено' : x.far ? '' : esc(x.lessonId ? lessonName(x.lessonId).full : 'урок не задан')}${x.moved ? ' <span class="muted small">перенесено</span>' : ''}</span>
    <span class="ss-a">${x.off ? '' : `<button type="button" class="text-btn" data-ss-move="${x.slot}">Перенести</button><button type="button" class="text-btn" data-ss-cancel="${x.slot}">Отменить</button>`}${(x.off || x.moved) && x.slot > now ? `<button type="button" class="text-btn" data-ss-restore="${x.slot}">Вернуть</button>` : ''}</span></div>${moving === x.slot ? form(x.slot) : ''}`).join('') + '</div>';
  box.hidden = false;
}
export async function sessAct(root, e) {
  const b = e.target.closest('[data-ss-cancel], [data-ss-restore], [data-ss-move], #ssSave, #ssCancelMove');
  if (!b) return false;
  if (b._busy) return true; // второе нажатие, пока идёт первое
  b._busy = true;
  const base = root + '/sessions/';
  try {
    if (b.dataset.ssCancel) await api(base + b.dataset.ssCancel + '/cancel', { method: 'POST' });
    else if (b.dataset.ssRestore) await api(base + b.dataset.ssRestore + '/restore', { method: 'POST' });
    else if (b.dataset.ssMove) { await loadSess(root, Number(b.dataset.ssMove)); return true; }
    else if (b.id === 'ssSave') {
      const dv = $('#ssDate').value, tv = $('#ssTime').value;
      if (!dv || !tv) { const er = $('#ssErr'); er.textContent = 'Выберите день и время'; er.hidden = false; return true; }
      await api(base + b.dataset.slot + '/move', { method: 'POST', body: { to: new Date(dv + 'T' + tv).getTime() } });
    }
  } catch (err) { const er = $('#ssErr'); if (er) { er.textContent = err.message; er.hidden = false; } else toast(err.message); return true; } finally { b._busy = false; }
  await loadSess(root);
  return 'saved';
}
