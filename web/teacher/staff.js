// Кабинет · «Сотрудники» (#/staff, 23.11, docs/TZ.md §1): руководитель или владелец заводит учителей и руководителей, сбрасывает пароль, отключает.
// Пароль показывается один раз — при создании или сбросе; в базе только отпечаток (server/services/staff.js).
import { $, api, esc, toast } from '/app/core.js';

const app = $('#app');
const ROLE = { teacher: 'Преподаватель', support: 'Саппорт', head: 'Руководитель обучения', manager: 'Менеджер' };
const when = (t) => (t ? new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : 'ещё не входил');

export async function render(shown = null) {
  let list;
  try { list = await api('/api/teacher/staff'); } catch (e) { app.innerHTML = `<main class="tq-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  app.innerHTML = `<main class="tq-page staff-page">
    ${shown ? `<section class="card staff-pass"><h2>Вход для сотрудника: ${esc(shown.name)}</h2>
      <dl class="staff-cred"><div><dt>Логин</dt><dd class="mono">${esc(shown.login)}</dd></div><div><dt>Пароль</dt><dd class="mono" id="staffPass">${esc(shown.password)}</dd></div></dl>
      <button type="button" class="btn sm" id="staffCopy">Скопировать логин и пароль</button><p class="muted small">Передайте сотруднику сейчас: пароль показывается один раз. Кнопка копирует логин, пароль и ссылку для входа.</p></section>` : ''}
    <section class="card"><div class="staff-list">${list.length ? list.map((s) => `<div class="staff-row${s.active ? '' : ' off'}">
      <span><b>${esc(s.name)}</b> <span class="muted small mono">${esc(s.login)}</span></span>
      <span class="muted small">${esc(ROLE[s.role] || s.role)} · ${s.active ? 'вход: ' + esc(when(s.lastLoginAt)) : 'отключён'}</span>
      <span class="staff-act">${s.active ? `<button type="button" class="text-btn" data-staff-pass="${esc(s.id)}">Новый пароль</button><button type="button" class="text-btn" data-staff-off="${esc(s.id)}">Отключить</button>` : `<button type="button" class="text-btn" data-staff-on="${esc(s.id)}">Включить</button>`}</span></div>`).join('') : '<p class="note">Сотрудников пока нет. Добавьте первого учителя.</p>'}</div></section>
    <form class="card staff-form" id="staffForm" novalidate>
      <label class="field"><span>Имя</span><input class="input" name="name" autocomplete="off"></label>
      <label class="field"><span>Логин (латиницей)</span><input class="input" name="login" autocomplete="off" autocapitalize="none"></label>
      <label class="field"><span>Роль</span><select class="input" name="role"><option value="teacher">Преподаватель</option><option value="support">Саппорт: второй учитель группы</option><option value="head">Руководитель обучения</option><option value="manager">Менеджер</option></select></label>
      <button type="submit" class="btn main">Добавить</button>
      <p class="error" id="staffErr" hidden></p>
    </form>
  </main>`;
  $('#staffCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(`Логин: ${shown.login}\nПароль: ${shown.password}\n${location.origin}${shown.role === 'manager' ? '/manager/' : '/teacher/'}`); toast('Скопировано'); } catch { /* выделить вручную */ } });
  $('#staffForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try { render(await api('/api/teacher/staff', { method: 'POST', body: { name: f.name.value, login: f.login.value, role: f.role.value } })); } catch (err) { const el = $('#staffErr'); el.textContent = err.message; el.hidden = false; }
  };
  app.onclick = async (e) => {
    const b = e.target.closest('[data-staff-off], [data-staff-on], [data-staff-pass]');
    if (!b) return;
    try {
      if (b.dataset.staffPass) { const s = list.find((x) => x.id === b.dataset.staffPass); const r = await api(`/api/teacher/staff/${b.dataset.staffPass}/password`, { method: 'POST' }); return render({ ...s, password: r.password }); }
      await api(`/api/teacher/staff/${b.dataset.staffOff || b.dataset.staffOn}/active`, { method: 'POST', body: { on: !!b.dataset.staffOn } });
      render();
    } catch (err) { toast(err.message); }
  };
}
