// Почему пришёл и почему ушёл (29.11): окно «Почему уходит?» и строки карточки ученика — у учителя (web/teacher/groups.js)
// и у менеджера (web/teacher/manager.js). base — адрес API своей роли: /api/teacher или /api/manager.
import { api, esc, toast } from '/app/core.js';
import { AIMS, CHOSE, LEAVE, BACK, checkLeave, checkWhy } from '/app/validate.js';

// ───────── Почему ушёл (29.11, Кирилл: «если ушёл раньше, почему, обязательно узнавать»): «Убрать из группы» — только с причиной.
// Ушёл с курса — можно сразу спросить самого ученика в WhatsApp: ссылка на его кабинет, там один вопрос (web/me/me.js exitHtml).
// Окно для нажатия открывается сразу, до запроса: иначе Safari его не откроет (как lookCabinet).
const NOT_LEFT = ['moved', 'mistake', 'done']; // не ушёл с курса: спрашивать ученика не о чем
function leaveDialog(s, { ask = true, omit = [] } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    const to = s.phone || s.parentPhone;
    wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="lvT" style="max-height:calc(100dvh - 32px);overflow:auto">
      <h2 id="lvT">Почему уходит?</h2><p><b>${esc(s.fullName)}</b>. Тесты и посещаемость сохранятся.</p>
      <div class="lv-list">${Object.entries(LEAVE).filter(([k]) => !omit.includes(k)).map(([k, t]) => `<label class="check-row"><input type="radio" name="reason" value="${k}" ${s.leftReason === k ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
      <label class="field" style="margin-top:12px"><span>Подробнее</span><textarea class="input" name="note" rows="2" maxlength="500">${esc(s.leftNote || '')}</textarea></label>
      ${ask && to ? `<label class="check-row" id="lvAsk" style="margin-top:12px"><input type="checkbox" name="ask" checked><span>Спросить ученика в WhatsApp, почему ушёл</span></label>` : ''}
      <p class="field-error" id="lvErr" aria-live="polite"></p>
      <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">${s.archived ? 'Сохранить' : 'Убрать из группы'}</button></div></form>`;
    document.body.append(wrap);
    const f = wrap.querySelector('form');
    const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    document.addEventListener('keydown', onKey, true);
    const sync = () => { const a = wrap.querySelector('#lvAsk'); if (a) a.hidden = NOT_LEFT.includes(f.reason.value); };
    f.onchange = sync; sync();
    wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) done(null); });
    f.onsubmit = (e) => {
      e.preventDefault();
      const L = checkLeave({ reason: f.reason.value, note: f.note.value });
      if (L.error) { const er = wrap.querySelector('#lvErr'); er.textContent = L.error; er.classList.add('show'); return; }
      const asking = f.ask?.checked && !NOT_LEFT.includes(L.reason);
      done({ leftReason: L.reason, leftNote: L.note, win: asking ? window.open('', '_blank') : null });
    };
    (f.querySelector('[name=reason]:checked') || f.reason[0]).focus();
  });
}
// написать ушедшему: ссылка на кабинет, там вопрос «почему ушли» (ссылка та же, что у ученика: renew: false)
export async function askWhy(s, w, base = '/api/teacher') {
  try {
    const r = await api(base + '/students/' + s.id + '/report-link', { method: 'POST', body: { renew: false } });
    const text = (s.phone ? `Здравствуйте${r.name ? ', ' + r.name : ''}! Это MetaLabs. Жаль, что вы больше не учитесь с нами.` : `Здравствуйте! Это MetaLabs. Жаль, что ${s.fullName} больше не учится с нами.`) + ` Расскажите, пожалуйста, почему: один вопрос, минута времени. Это поможет нам стать лучше.\n${location.origin + r.path}`;
    const url = 'https://wa.me/' + (s.phone || s.parentPhone) + '?text=' + encodeURIComponent(text);
    if (w) w.location.href = url; else location.href = url;
  } catch (e) { w?.close(); toast(e.message); }
}
// ученик уже сказал сам, почему ушёл, — об этом уходе, а не о прошлом (27.12)
const told = (s) => !!s.archived && s.exitAt > 0 && s.exitAt >= s.leftAt;
// убрать из группы (или у убранного поправить причину); результат — ученик или null (отменили)
// omit — причины, у которых своя кнопка (у менеджера с 24.12: «Заморозить» со сроком, «Пропал», «Повторное обучение»)
export async function leaveStudent(s, after, base = '/api/teacher', { omit = [] } = {}) {
  const r = await leaveDialog(s, { ask: !told(s), omit });
  if (!r) return null;
  try { await api(base + '/students/' + s.id, { method: 'PATCH', body: { archived: true, leftReason: r.leftReason, leftNote: r.leftNote } }); } catch (e) { r.win?.close(); toast(e.message); return leaveStudent({ ...s, leftReason: r.leftReason, leftNote: r.leftNote }, after, base, { omit }); } // не сохранилось: окно снова, с той же причиной и текстом
  if (r.win) askWhy(s, r.win, base);
  if (!s.archived) toast(s.fullName + ' убран(а) из группы', 9000, { label: 'Вернуть', run: async () => { try { await api(base + '/students/' + s.id, { method: 'PATCH', body: { archived: false, backReason: 'mistake' } }); after(); } catch (e) { toast(e.message); } } });
  else toast('Причина сохранена');
  after();
  return r;
}

// зачем пришёл (анкета) и почему ушёл (со слов преподавателя и самого ученика)
export function whyHtml(s) {
  const chose = (s.chose || []).map((k) => (k === 'other' && s.choseNote ? 'другое: ' + s.choseNote : CHOSE[k])).filter(Boolean).join(', ');
  const rows = [];
  if (s.aim || chose) rows.push(`<p><b>Цель:</b> ${esc(AIMS[s.aim] || 'не указана')}${chose ? ` · <b>Почему MetaLabs:</b> ${esc(chose)}` : ''}</p>`);
  if (s.archived) {
    const to = s.phone || s.parentPhone;
    rows.push(`<p><b>Почему ушёл:</b> ${s.leftReason ? esc(LEAVE[s.leftReason] + (s.leftNote ? ': ' + s.leftNote : '')) : 'не указано'} <button type="button" class="text-btn" id="whyEdit">Изменить</button></p>`);
    if (!NOT_LEFT.includes(s.leftReason)) rows.push(told(s) ? `<p><b>Сам ученик:</b> ${esc(LEAVE[s.exitReason] + (s.exitNote ? ': ' + s.exitNote : ''))}</p>`
      : `<p><b>Сам ученик:</b> ещё не ответил${to ? ' <button type="button" class="text-btn" id="whyAsk">Спросить в WhatsApp</button>' : ''}</p>`);
  }
  return rows.length ? `<section class="card why-card">${rows.join('')}</section>` : '';
}

// причина действия (26.12): список и «Подробнее»; «Другое» без слов не уйдёт (checkWhy, сервер так же)
export const whyFields = (list, pre) => `<div class="lv-list">${Object.entries(list).map(([k, t]) => `<label class="check-row"><input type="radio" name="reason" value="${k}"${k === pre ? ' checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div>
  <label class="field" style="margin-top:12px"><span>Подробнее</span><textarea class="input" name="note" rows="2" maxlength="500"></textarea></label>`;

// ───────── Вернуть в группу или разморозить (26.12): только с причиной; у замороженного сразу выбрано «Заморозка закончилась».
// С 27.12 и у учителя («Убраны из группы» → «Вернуть»)
export function backDialog(s, after, base = '/api/teacher') {
  const frozen = s.leftReason === 'freeze';
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="bkT" style="max-height:calc(100dvh - 32px);overflow:auto">
    <h2 id="bkT">${frozen ? 'Разморозить' : 'Вернуть в группу'}</h2><p><b>${esc(s.fullName)}</b>. Почему возвращается?</p>
    ${whyFields(BACK, frozen ? 'freeze' : '')}
    <p class="field-error" id="bkErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">${frozen ? 'Разморозить' : 'Вернуть'}</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form'), close = () => wrap.remove(), er = wrap.querySelector('#bkErr');
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  (f.querySelector('[name=reason]:checked') || f.reason[0]).focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const W = checkWhy(BACK, { reason: f.reason.value, note: f.note.value });
    if (W.error) { er.textContent = W.error; er.classList.add('show'); return; }
    const btn = f.querySelector('button:not([type])'); btn.disabled = true;
    try { await api(base + '/students/' + s.id, { method: 'PATCH', body: { archived: false, backReason: W.reason, backNote: W.note } }); close(); toast(s.fullName + ': снова в группе'); after(); }
    catch (x) { btn.disabled = false; er.textContent = x.message; er.classList.add('show'); }
  };
}
