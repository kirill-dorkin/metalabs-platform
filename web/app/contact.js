// «Связался» (22.12, SPEC.md §7.35; Кирилл: «чтобы они связывались. Либо они, либо менеджер»): одна строка «кто и когда связался»
// и окно отметки. Общие для саппорта, учителя (web/teacher/groups.js, work.js) и менеджера (web/teacher/manager.js); сервер —
// server/services/contacts.js. base — '/api/teacher' или '/api/manager'
import { api, esc, toast, confirmDialog } from '/app/core.js';

const dayMonth = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

// «Связался саппорт Нурлан, 22 декабря: мама сказала, болел»
// с 24.12 у менеджера по работе с клиентами ещё итог: «…, 24 декабря: заболел; мама сказала, болеет»
export const contactText = (c) => `Связался ${c.roleWord ? c.roleWord + ' ' : ''}${c.by}, ${dayMonth(c.at)}${c.outcomeText || c.note ? ': ' + [c.outcomeText, c.note].filter(Boolean).join('; ') : ''}`;
export const contactHtml = (c) => (c ? `<p class="care-contact">${esc(contactText(c))}</p>` : '');

// окно: о чём договорились (по желанию) → отметка. true — отмечено
// text — уже вписанное: сервер отказал или пропала связь, окно открывается снова с тем же текстом
export async function askContact(studentId, name, base = '/api/teacher', text = '') {
  const shown = confirmDialog({
    title: `Связался: ${name}`,
    text: `<p class="note" style="margin:0 0 8px">Отметку увидят учитель, саппорт и менеджер: второй не будет звонить о том же.</p>
      <label class="field"><span>О чём договорились (по желанию)</span><textarea class="input" id="contactNote" rows="3" maxlength="300" placeholder="Например: мама сказала, болел; с понедельника придёт">${esc(text)}</textarea></label>`,
    ok: 'Отметить',
  });
  const note = document.querySelector('.overlay:last-of-type #contactNote');
  note?.focus();
  if (!(await shown)) return false;
  try {
    await api(`${base}/students/${encodeURIComponent(studentId)}/contact`, { method: 'POST', body: { note: note?.value || '' } });
    toast('Отмечено');
    return true;
  } catch (e) { toast(e.message); return askContact(studentId, name, base, note?.value || ''); }
}
