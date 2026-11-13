// Кабинет · итоговые тесты: проверка полей формы тестирования (новое тестирование и «Настройки» тестирования).
import { esc, toast } from '/app/core.js';
import { titleError, durationError, rosterErrors, pointsError } from '/app/validate.js';

// ── Ошибки под полями формы
export function fieldErr(form, name, msg) {
  const input = form.querySelector(`[name="${name}"]`);
  if (!input) return;
  let box = form.querySelector(`.field-error[data-for="${name}"]`);
  if (!box) {
    box = document.createElement('small');
    box.className = 'field-error';
    box.dataset.for = name;
    input.insertAdjacentElement('afterend', box);
  }
  box.innerHTML = msg || '';
  box.classList.toggle('show', !!msg);
  input.classList.toggle('invalid', !!msg);
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}
const rosterMsg = (bad) => `Исправьте строки списка:<br>${bad.slice(0, 6).map((b) => `<b>${b.n}.</b> ${esc(b.line)} — ${esc(b.error)}`).join('<br>')}${bad.length > 6 ? `<br>…и ещё ${bad.length - 6}` : ''}`;

// Проверяем поля тестирования; возвращает true, если всё верно
export function checkSessionForm(form) {
  const fd = new FormData(form);
  let ok = true;
  const set = (name, msg) => { fieldErr(form, name, msg); if (msg && ok) { form.querySelector(`[name="${name}"]`).focus(); ok = false; } };
  // в новом тестировании название и время необязательны — подставятся сами
  const optional = form.id === 'createForm';
  if (fd.has('title') && !(optional && !String(fd.get('title')).trim())) set('title', titleError(fd.get('title')));
  if (fd.has('durationMin') && !(optional && !String(fd.get('durationMin')).trim())) set('durationMin', durationError(fd.get('durationMin')));
  if (fd.has('roster')) { const bad = rosterErrors(fd.get('roster')); set('roster', bad.length ? rosterMsg(bad) : ''); }
  return ok;
}
export function liveValidate(form) {
  form.addEventListener('input', (e) => { if (e.target.classList.contains('invalid')) checkSessionForm(form); });
}
export function serverErr(form, ex) {
  if (ex.field && form.querySelector(`[name="${ex.field}"]`)) {
    fieldErr(form, ex.field, ex.lines ? rosterMsg(ex.lines) : esc(ex.message));
    form.querySelector(`[name="${ex.field}"]`).focus();
  } else toast(ex.message);
}


// Блоки курса (банки итоговых) — общие для экранов «Новое тестирование» и «Вопросы»
export const examState = { exams: [] };
export const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
