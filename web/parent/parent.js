// Кабинет родителя (24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость»). Только чтение.
// Родитель входит на общей странице /me/ своим номером и паролем 0000 (web/me/enter.js): ключ родителя — mlp_par.
// Несколько детей — переключатель сверху. Ячейки посещения — те же, что у учителя и ученика (web/app/summary.js), стили — кабинета ученика (me.css).
import { esc, creditLine } from '/app/core.js';
import { attCell, CSS } from '/app/summary.js';

const app = document.getElementById('app');
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* приватный режим */ } },
};
const st = document.createElement('style');
st.textContent = CSS + `.pa-kids{display:flex;flex-wrap:wrap;gap:8px}.pa-ls{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.pa-ls li{display:grid;gap:4px;padding-top:12px;border-top:1px solid var(--line)}.pa-ls li:first-child{border-top:0;padding-top:0}
.pa-ls .pa-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.pa-ls small{color:var(--muted);font-size:12px}
.en-err{color:var(--bad);font-size:13px}.en-err:empty{display:none}
.pa-mods{list-style:none;margin:0;padding:0;display:grid;gap:8px}.pa-mods li{display:flex;justify-content:space-between;align-items:center;gap:12px}`;
document.head.append(st);

// Менеджер MetaLabs (тот же номер, что в кабинете ученика: web/me/me.js)
const MANAGER_WA = '996990311113';
const wa = (text) => `https://wa.me/${MANAGER_WA}?text=${encodeURIComponent(text)}`;
const STAGE = { prepayment: 'предоплата', paid: 'оплачено' };
const day = (ms) => (ms ? new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : '');
const top = `<header class="me-top"><span class="me-brand" translate="no"><img src="/app/logo.svg" alt="" width="22" height="22">MetaLabs</span><button type="button" class="me-link" id="paOut">Выйти</button></header>`;

async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: ls.get('mlp_par'), ...body }) }).catch(() => { throw new Error('Нет связи: проверьте интернет и попробуйте ещё раз'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { ls.del('mlp_par'); location.replace('/me/'); throw new Error('Войдите заново'); }
  if (!r.ok) throw Object.assign(new Error(d.error || 'Не получилось'), { status: r.status });
  return d;
}
const show = (html) => {
  app.innerHTML = top + html + `<p class="me-by">${creditLine()}</p>`;
  document.getElementById('paOut').onclick = () => { ls.del('mlp_par'); location.replace('/me/'); };
};

// первый вход с 0000: свой пароль, иначе войдёт любой, кто знает номер
function passwordForm() {
  show(`<form class="me-card" id="paPass" novalidate><h1 class="me-h1">Придумайте свой пароль вместо 0000</h1>
    <label class="field"><span>Новый пароль</span><input class="input" name="password" type="password" autocomplete="new-password" maxlength="200" aria-describedby="paErr"></label>
    <p class="me-hint">Не короче 8 знаков. Дальше входите своим номером телефона и этим паролем.</p>
    <button class="action">Сохранить</button><p class="en-err" id="paErr" aria-live="polite"></p></form>`);
  const f = document.getElementById('paPass');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button'); btn.disabled = true;
    try { ls.set('mlp_par', (await post('/api/parent/password', { password: f.password.value })).p); load(); } catch (x) { btn.disabled = false; document.getElementById('paErr').textContent = x.status ? x.message : 'Нет связи: попробуйте ещё раз'; }
  };
}

function payHtml(c) {
  const p = c.payment;
  if (!p) return '<section class="me-card"><h2>Оплата</h2><p class="me-hint">Сведений об оплате пока нет: их присылает менеджер.</p></section>';
  const rem = p.reminders.map((r) => `<li>${esc(r.title)}: ${Number(r.amount).toLocaleString('ru-RU')} сом, срок ${esc(String(r.due).split('-').reverse().join('.'))}${r.overdue ? ' <span class="sm-pill bad">просрочено</span>' : ''}</li>`).join('');
  return `<section class="me-card"><h2>Оплата</h2>
    ${p.blocked ? `<div class="callout red" role="status"><b>Доступ приостановлен</b>: ${esc(p.reason)}. Прогресс ребёнка сохранён, доступ вернётся после оплаты.</div>` : p.reminders.some((r) => r.overdue) ? '' : `<p><span class="sm-pill good">${esc(STAGE[p.stage] || 'доступ открыт')}</span></p>`}
    ${rem ? `<ul class="pa-mods">${rem}</ul>` : ''}</section>`;
}

function studyHtml(c) {
  if (!c.group) return '<section class="me-card"><h2>Учёба</h2><p class="me-hint">Ребёнка ещё не поставили в группу: здесь появятся уроки, посещения и оценки.</p></section>';
  const g = c.progress;
  const test = (w) => (!w?.test ? '' : w.test.taken ? `<span class="sm-pill ${w.test.ok ? 'good' : 'mid'}">тест ${w.test.best}%</span>` : '<span class="sm-pill bad">тест не сдан</span>');
  // как в кабинете ученика (web/me/me.js partWord): сдал исправленное — ждёт проверки, а не прежняя оценка (27.12)
  // срок домашнего впереди: это ещё не долг (02.01). Практика видна рядом: она входит в оценку блока
  const word = (name, h) => (!h.sent ? (h.deadline > Date.now() ? ['mid', `${name}: сдать до ${day(h.deadline)}`] : ['bad', name + ' не сдано']) : h.pending ? ['mid', name + ' сдано, ждёт проверки' + (h.grade !== null ? ', прежняя оценка ' + h.grade : '')] : [h.grade >= 4 ? 'good' : h.grade === 3 ? 'mid' : 'bad', name + ' оценка ' + h.grade + (h.late ? ', сдано позже срока' : '')]);
  const part = (name, h) => { if (!h) return ''; const [tone, text] = word(name, h); return `<span class="sm-pill ${tone}">${text}</span>`; };
  const lessons = c.lessons; // свежие сверху: так их уже отдаёт кабинет (cabinet.js), переворот ставил сверху самый старый
  return `<section class="me-card"><h2>Успеваемость</h2>
      <div class="me-kpis">
        <div class="me-kpi"><b>${g.attendance !== null ? g.attendance + '%' : '—'}</b><span>посещаемость</span></div>
        <div class="me-kpi"><b>${g.lessons ? `${g.passed} из ${g.lessons}` : '—'}</b><span>тестов сдано: от ${g.passPercent}% верных</span></div>
      </div>
      ${c.grades.length ? `<ul class="pa-mods">${c.grades.map((m) => `<li><span>${esc(m.title)}</span><b>${m.mark !== null ? m.mark : 'пока нет'}</b></li>`).join('')}</ul><p class="me-hint">Оценка блока курса: средняя по урокам (тест, самостоятельное, домашнее).</p>` : ''}
    </section>
    <section class="me-card"><h2>Посещения и задания</h2>
      ${lessons.length ? `<ul class="pa-ls">${lessons.map((l) => `<li><b>${esc(day(l.date))} · ${esc(l.name)}</b>${l.title ? `<small>${esc(l.title)}</small>` : ''}<div class="pa-row">${l.before && !l.att ? '<small>до прихода в группу</small>' : l.live && l.att?.status === 'absent' ? '<span class="sm-pill mid">урок идёт, ещё не отмечен</span>' : attCell(l.att, l.live)}${test(l.work)}${part('самостоятельное', l.work?.joint)}${part('домашнее', l.work?.homework)}</div></li>`).join('')}</ul>` : '<p class="me-hint">Уроков ещё не было.</p>'}
    </section>`;
}

let kids = [], away = '', asked = '';
async function child(id) {
  asked = id;
  ls.set('mlp_par_kid', id);
  const name = kids.find((k) => k.id === id)?.name || '';
  const pick = kids.length > 1 ? `<div class="pa-kids" role="group" aria-label="Ребёнок">${kids.map((k) => `<button type="button" class="action sm${k.id === id ? '' : ' secondary'}" data-kid="${esc(k.id)}" aria-pressed="${k.id === id}">${esc(k.name)}</button>`).join('')}</div>` : '';
  const head = `<section class="me-card"><h1 class="me-h1">${esc(name)}</h1>${pick}${away}</section>`;
  show(head + '<p class="me-hint" role="status">Загружаю…</p>');
  bind(); // и пока загружается, можно выбрать другого ребёнка
  let c;
  try { c = await post('/api/parent/child', { id }); } catch (x) { if (asked !== id) return; show(head + `<div class="callout red" role="alert">${esc(x.message)}</div>`); return bind(); }
  if (asked !== id) return; // уже выбрали другого ребёнка: его страницу не заменяем
  document.title = c.name + ' · MetaLabs';
  show(head + (c.group ? `<p class="me-hint">Группа ${esc(c.group)}</p>` : '') + payHtml(c) + studyHtml(c)
    + `<section class="me-card"><h2>Вопрос по оплате или учёбе</h2><p><a class="action secondary" href="${wa(`Здравствуйте! Я родитель ученика ${c.name}${c.group ? ', группа ' + c.group : ''}. `)}" target="_blank" rel="noopener">Написать менеджеру в WhatsApp</a></p></section>`);
  bind();
}
function bind() { app.querySelectorAll('[data-kid]').forEach((b) => { b.onclick = () => child(b.dataset.kid); }); }

async function load() {
  if (!ls.get('mlp_par')) return location.replace('/me/');
  let s;
  try { s = await post('/api/parent/state', {}); } catch (x) { if (x.status) show(`<div class="callout red" role="alert">${esc(x.message)}</div>`); else show('<div class="callout red" role="alert">Нет связи: обновите страницу.</div>'); return; }
  if (s.newPassword) return passwordForm();
  kids = s.children;
  away = (s.away || []).map((k) => `<p class="me-hint">${esc(k.name)}: ${k.frozen ? 'обучение заморожено' : 'сейчас не в группе'}. Прогресс сохранён.</p>`).join('');
  if (!kids.length) {
    return show(`<section class="me-card"><h1 class="me-h1">Кабинет родителя</h1>${away || '<p class="me-hint">Учеников с вашим номером сейчас нет в группах. Если ребёнок учится, напишите менеджеру: он проверит номер родителя в анкете.</p>'}
      <p><a class="action secondary" href="${wa(away ? 'Здравствуйте! Я родитель, вопрос о возвращении к учёбе.' : 'Здравствуйте! Я родитель, в кабинете родителя не видно моего ребёнка.')}" target="_blank" rel="noopener">Написать менеджеру в WhatsApp</a></p></section>`);
  }
  const saved = ls.get('mlp_par_kid');
  child(kids.some((k) => k.id === saved) ? saved : kids[0].id);
}
load();
