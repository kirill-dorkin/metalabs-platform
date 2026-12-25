// Кабинет · «Сотрудники» (#/staff, 23.11, docs/TZ.md §1): руководитель или владелец заводит учителей и руководителей, сбрасывает пароль, отключает.
// Пароль показывается один раз — при создании или сбросе; в базе только отпечаток (server/services/staff.js).
import { $, api, esc, toast, once, keepWork, onPage } from '/app/core.js';

const app = $('#app');
// 23.12, Кирилл: «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт»: роли «Саппорт» нет,
// саппорта ставит менеджер в группе (SPEC.md §7.36); старые строки 'support' сервер отдаёт как 'teacher'
// 24.12 «Менеджер по работе с клиентами» — отдельная роль (Кирилл: «Менеджер и менеджер по работе с клиентами - разные роли»): «С кем связаться» на /clients/
const ROLE = { teacher: 'Преподаватель', head: 'Руководитель обучения', manager: 'Менеджер', client: 'Менеджер по работе с клиентами' };
const HOME = { manager: '/manager/', client: '/clients/' };
const roleOptions = (cur) => Object.entries(ROLE).map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('');
const when = (t) => (t ? new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : 'ещё не входил');

// editing — id сотрудника, чьи имя и роль сейчас правят (23.12, Кирилл: «неправильно добавил и ничего не могу исправить»)
export async function render(shown = null, editing = null) {
  let list;
  const live = onPage();
  try { list = await api('/api/teacher/staff'); } catch (e) { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  // 25.12: соседняя кнопка («Отключить», «Изменить») не стирает вписанное в «Добавить» и показанный один раз пароль
  const back = app.querySelector('.staff-page') ? keepWork(app) : () => {};
  app.innerHTML = `<main class="tq-page staff-page">
    ${shown ? `<section class="card staff-pass"><h2>Вход для сотрудника: ${esc(shown.name)}</h2>
      <dl class="staff-cred"><div><dt>Логин</dt><dd class="mono">${esc(shown.login)}</dd></div><div><dt>Пароль</dt><dd class="mono" id="staffPass">${esc(shown.password)}</dd></div></dl>
      <button type="button" class="btn sm" id="staffCopy">Скопировать логин и пароль</button><p class="muted small">Передайте сотруднику сейчас: пароль показывается один раз. Кнопка копирует логин, пароль и ссылку для входа.</p></section>` : ''}
    <section class="card"><div class="staff-list">${list.length ? list.map((s) => s.id === editing ? `<form class="staff-row staff-edit" data-staff-save="${esc(s.id)}" novalidate>
      <label class="field"><span>Имя</span><input class="input" name="name" value="${esc(s.name)}" autocomplete="off"></label>
      <label class="field"><span>Роль</span><select class="input" name="role">${roleOptions(s.role)}</select></label>
      <span class="staff-act"><button type="submit" class="btn sm">Сохранить</button><button type="button" class="text-btn" data-staff-cancel="1">Отмена</button></span></form>` : `<div class="staff-row${s.active ? '' : ' off'}">
      <span><b>${esc(s.name)}</b> <span class="muted small mono">${esc(s.login)}</span></span>
      <span class="muted small">${esc(ROLE[s.role] || s.role)} · ${s.active ? 'вход: ' + esc(when(s.lastLoginAt)) : 'отключён'}</span>
      <span class="staff-act"><button type="button" class="text-btn" data-staff-edit="${esc(s.id)}">Изменить</button>${s.active ? `<button type="button" class="text-btn" data-staff-pass="${esc(s.id)}">Новый пароль</button><button type="button" class="text-btn" data-staff-off="${esc(s.id)}">Отключить</button>` : `<button type="button" class="text-btn" data-staff-on="${esc(s.id)}">Включить</button>`}</span></div>`).join('') : '<p class="note">Сотрудников пока нет. Добавьте первого учителя.</p>'}</div></section>
    <form class="card staff-form" id="staffForm" novalidate>
      <label class="field"><span>Имя</span><input class="input" name="name" autocomplete="off"></label>
      <label class="field"><span>Логин (латиницей)</span><input class="input" name="login" autocomplete="off" autocapitalize="none"></label>
      <label class="field"><span>Роль</span><select class="input" name="role">${roleOptions('teacher')}</select></label>
      <button type="submit" class="btn main">Добавить</button>
      <p class="error" id="staffErr" hidden></p>
    </form>
  </main>`;
  back();
  const again = (...a) => live() && render(...a);
  $('#staffCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(`Логин: ${shown.login}\nПароль: ${shown.password}\n${location.origin}${HOME[shown.role] || '/teacher/'}`); toast('Скопировано'); } catch { /* выделить вручную */ } });
  $('#staffForm').onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    once(f, async () => { try { await again(await api('/api/teacher/staff', { method: 'POST', body: { name: f.name.value, login: f.login.value, role: f.role.value } })); } catch (err) { const el = $('#staffErr'); if (el) { el.textContent = err.message; el.hidden = false; } else toast(err.message); } });
  };
  app.querySelector('[data-staff-save]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    once(f, async () => { await api('/api/teacher/staff/' + f.dataset.staffSave, { method: 'POST', body: { name: f.name.value, role: f.role.value } }); toast('Сохранено'); await again(shown); });
  });
  app.onclick = async (e) => {
    if (e.target.closest('[data-staff-cancel]')) return render(shown);
    const ed = e.target.closest('[data-staff-edit]');
    if (ed) return render(shown, ed.dataset.staffEdit);
    const b = e.target.closest('[data-staff-off], [data-staff-on], [data-staff-pass]');
    if (!b) return;
    // once: два быстрых нажатия «Новый пароль» сбрасывали пароль дважды, на экране мог остаться уже недействительный
    once(b, async () => {
      if (b.dataset.staffPass) { const s = list.find((x) => x.id === b.dataset.staffPass); const r = await api(`/api/teacher/staff/${b.dataset.staffPass}/password`, { method: 'POST' }); return again({ ...s, password: r.password }); }
      await api(`/api/teacher/staff/${b.dataset.staffOff || b.dataset.staffOn}/active`, { method: 'POST', body: { on: !!b.dataset.staffOn } });
      await again(shown);
    });
  };
}
