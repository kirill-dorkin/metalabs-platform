// Кабинет менеджера по работе с клиентами (24.12, адрес /clients/; Кирилл: «ОБЯЗАТЕЛЬНО надо, что бы было это делать комфортно Айшооле»).
// Один экран, один список «С кем связаться» (docs/UX.md §5з60): строка — ученик, группа, причина, телефон; главное действие —
// «Написать в WhatsApp» с готовым текстом, затем «Связался» с итогом. Отмеченные уходят в «Сделано сегодня».
// Сервер: server/services/clients.js. Блоки и классы — из кабинета менеджера (web/app/manager.css), новый стиль не заводим.
import { $, api, esc, toast } from '/app/core.js';
import { plural, tel, wa } from './manager.js';

const app = $('#app');
const TZ = 'Asia/Bishkek';
const day = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' });
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const WA_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';

// «18, 20 и 22 декабря» (месяц у последней, если все в одном месяце)
export function dates(list) {
  if (list.length > 5) return 'с ' + day(list[0]); // длинный перечень дат в WhatsApp не читают
  const d = list.map(day);
  const one = d.every((x) => x.split(' ')[1] === d.at(-1).split(' ')[1]);
  const s = one ? [...d.slice(0, -1).map((x) => x.split(' ')[0]), d.at(-1)] : d;
  return s.length > 1 ? s.slice(0, -1).join(', ') + ' и ' + s.at(-1) : s[0];
}
// причина словами: сколько занятий подряд и какие, договор
export const reasons = (x) => [
  x.missed.length ? `пропустил(а) ${x.missed.length} ${plural(x.missed.length, 'занятие', 'занятия', 'занятий')} подряд: ${dates(x.missed)}` : '',
  x.contract ? 'договор не подписан' : '',
].filter(Boolean);
// вежливый текст в WhatsApp: ученику или, если номера ученика нет, родителю
export function waText(x) {
  const toParent = !x.phone;
  const hi = toParent ? `Здравствуйте${x.parentName ? ', ' + x.parentName : ''}! Это MetaLabs, по поводу ${x.firstName || x.name}.` : `Здравствуйте, ${x.firstName || x.name}! Это MetaLabs.`;
  const parts = [];
  if (x.missed.length) parts.push(`${toParent ? 'Он(а) пропустил(а)' : 'Вы пропустили'} занятия ${dates(x.missed)}. Всё ли в порядке? Если что-то мешает или тема показалась сложной, напишите: поможем догнать группу.`);
  if (x.contract) parts.push('Договор на обучение пока не подписан. Подскажите, когда вам удобно его подписать?');
  return hi + ' ' + parts.join(' ');
}

function row(x) {
  const to = x.phone || x.parentPhone;
  const main = to ? `<a class="btn cl-wa" href="https://wa.me/${esc(to)}?text=${encodeURIComponent(waText(x))}" target="_blank" rel="noopener">${WA_ICON}<span>Написать в WhatsApp${x.phone ? '' : ' родителю'}</span></a>` : '';
  return `<div class="mg-row cl-row" data-st="${esc(x.id)}">
    <span class="mg-who"><b class="mg-name">${esc(x.name)}</b><small>${esc(x.group)} · ${esc(reasons(x).join(' · '))}</small>
      ${x.noAnswerAt ? `<small class="cl-again">Не ответил(а) ${esc(day(x.noAnswerAt))} в ${time(x.noAnswerAt)}: попробуйте ещё раз</small>` : ''}
      <small>${x.phone ? `Ученик: ${tel(x.phone)}` : 'Номера ученика нет'}${x.parentPhone ? ` · ${esc(x.parentName || 'Родитель')}: ${tel(x.parentPhone)}` : ''}</small></span>
    <span class="mg-acts cl-acts">${main}${x.phone && x.parentPhone ? wa(x.parentPhone, 'Родителю', waText({ ...x, phone: null })) : ''}<button type="button" class="btn" data-done>Связался</button></span></div>`;
}

export async function render() {
  let d;
  try { d = await api('/api/clients/list'); } catch (e) { if (e.status === 401) dispatchEvent(new Event('teacher-auth-lost')); app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  app.innerHTML = `<main class="tq-page mg-page" id="clCalls">
    <section class="pairs-card"><div class="mg-lesson-h"><b>С кем связаться</b><span>${d.todo.length || ''}</span></div>
      ${d.todo.map(row).join('') || '<p class="mg-none">Сейчас связываться не с кем: все ходят, договоры подписаны.</p>'}</section>
    ${d.done.length ? `<section class="pairs-card"><div class="mg-lesson-h"><b>Сделано сегодня</b><span>${d.done.length}</span></div>
      ${d.done.map((x) => `<div class="mg-row"><span class="mg-who"><b class="mg-name">${esc(x.name)}</b><small>${esc(x.group)} · ${esc(cap(x.outcomeText))}${x.note ? ': ' + esc(x.note) : ''}</small></span><span class="mg-tel">${time(x.at)}</span></div>`).join('')}</section>` : ''}
  </main>`;
  app.onclick = (e) => {
    const b = e.target.closest('[data-done]');
    if (!b) return;
    const x = d.todo.find((t) => t.id === b.closest('[data-st]').dataset.st);
    if (x) doneDialog(x, d.outcomes);
  };
}

// «Связался»: чем закончилось (обязательно) и заметка (у «Другое» обязательна) → строка уходит в «Сделано сегодня»
function doneDialog(x, outcomes) {
  const wrap = document.createElement('div');
  wrap.className = 'overlay';
  wrap.innerHTML = `<form class="dialog" role="dialog" aria-modal="true" aria-labelledby="clT" style="max-height:calc(100dvh - 32px);overflow:auto">
    <h2 id="clT">Связался: ${esc(x.name)}</h2>
    <div class="lv-list">${Object.entries(outcomes).map(([k, t]) => `<label class="check-row"><input type="radio" name="outcome" value="${esc(k)}"><span>${esc(cap(t))}</span></label>`).join('')}</div>
    <label class="field" style="margin-top:12px"><span>Заметка</span><textarea class="input" name="note" rows="2" maxlength="300" placeholder="Например: болел, с понедельника придёт"></textarea></label>
    <p class="field-error" id="clErr" aria-live="polite"></p>
    <div class="actions" style="margin-top:18px;justify-content:flex-end"><button type="button" class="action secondary" data-r="0">Отмена</button><button class="action">Отметить</button></div></form>`;
  document.body.append(wrap);
  const f = wrap.querySelector('form');
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-r="0"]')) close(); });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const er = wrap.querySelector('#clErr'), btn = f.querySelector('button:not([type])');
    btn.disabled = true;
    try {
      await api(`/api/clients/students/${encodeURIComponent(x.id)}/contact`, { method: 'POST', body: { outcome: f.outcome.value, note: f.note.value } });
      close();
      toast(f.outcome.value === 'no_answer' ? 'Вернётся в список завтра' : 'Отмечено: учитель и саппорт это увидят');
      render();
    } catch (err) { btn.disabled = false; er.textContent = err.message; er.classList.add('show'); }
  };
  f.outcome[0].focus();
}
