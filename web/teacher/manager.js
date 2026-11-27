// Кабинет менеджера (23.11, Кирилл: «менеджер находит любого ученика и даёт по нему надёжные данные; ничего лишнего»). 24.11 собран
// по исследованиям (docs/UX.md §5ш) из тех же блоков, что кабинет преподавателя. 28.11 записи на пробный здесь больше нет: людей
// записывает CRM (Кирилл: «"Записать на пробный урок" ненужная функция»); «Пробный урок» — кто пришёл на показы (web/teacher/trial.js).
//   #/students      «Ученики»: все ученики по группам, поиск по фамилии, имени, телефону или группе; #/students/<id> — карточка:
//                   контакты, посещаемость, учёба, следующее занятие, «Скопировать сводку» для родителя.
// Общее для списков: телефон — ссылкой; WhatsApp — кнопкой в строке.
import { $, api, esc, toast } from '/app/core.js';
import { findStudents } from '/app/find-student.js';
import { formatPhone } from '/app/validate.js';

const app = $('#app');
const TZ = 'Asia/Bishkek';
const fail = (e) => { app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; };
const time = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const short = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long' });
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const lessonShort = (title) => String(title || '').split('. ')[0]; // «JavaScript #14. DOM: поиск элементов» → «JavaScript #14»
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const WA_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.5z"/></svg>';
const wa = (phone, label, text, attrs = '') => (phone ? `<a class="wa-btn"${attrs} href="https://wa.me/${esc(phone)}${text ? '?text=' + encodeURIComponent(text) : ''}" target="_blank" rel="noopener">${WA_ICON}<span>${esc(label)}</span></a>` : '');
// телефон — ссылкой: с телефона звонок в одно касание; номера нет — что оставил гость (место в строке остаётся, колонки не съезжают)
const tel = (phone, none = '') => (phone ? `<a class="mg-tel" href="tel:+${esc(phone)}">${esc(formatPhone(phone))}</a>` : `<span class="mg-tel">${esc(none)}</span>`);
const pill = (text, cls) => `<span class="pill${cls ? ' ' + cls : ''}">${esc(text)}</span>`;

// ───────── Ученики: все по группам и поиск
export async function renderPeople(query) {
  let data;
  try { data = await api('/api/manager/people'); } catch (e) { return fail(e); }
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
  const coll = (a, b) => a.localeCompare(b, 'ru', { numeric: true });
  const groups = data.groups.filter((g) => !g.archived).sort((a, b) => coll(a.title, b.title));
  // строка ученика: вся ведёт в карточку; WhatsApp — сразу из списка
  const row = (s, sub) => `<div class="mg-row"><span class="mg-who"><a class="mg-name" href="#/students/${esc(s.id)}">${esc(s.fullName)}</a>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${tel(s.phone, 'нет телефона')}<span class="mg-act">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}</span></div>`;
  app.innerHTML = `<main class="tq-page mg-page" id="mgPeople">
    <label class="mg-search"><input class="input" type="search" id="mgQ" value="${esc(query?.get('q') || '')}" placeholder="Фамилия, имя, телефон или группа" aria-label="Найти ученика: фамилия, имя, цифры телефона или группа" autocomplete="off" spellcheck="false">
      <small>Ищутся и ушедшие ученики.</small></label>
    <section class="pairs-card" id="mgFound"></section>
  </main>`;
  const input = $('#mgQ'), out = $('#mgFound');
  const draw = () => {
    const q = input.value.trim();
    history.replaceState(null, '', '#/students' + (q ? '?q=' + encodeURIComponent(q) : ''));
    out.classList.toggle('mg-browse', !q);
    if (!q) { // без запроса — все ученики по группам: можно и пролистать, и найти глазами
      out.innerHTML = groups.map((g) => { const list = g.students.filter((s) => !s.archived).sort((a, b) => coll(a.fullName, b.fullName));
        return list.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>${esc(g.title)}</b><span>${list.length} ${plural(list.length, 'ученик', 'ученика', 'учеников')}</span></div>${list.map((s) => row(s)).join('')}</div>` : ''; }).join('')
        || '<p class="mg-none">Учеников пока нет. Они появятся, когда руководитель заведёт группы.</p>';
      return;
    }
    const all = data.groups.map((g) => ({ ...g, students: g.students.map((s) => ({ ...s, archived: false, gone: s.archived })) }));
    const hit = new Map(findStudents(all, q, 50).map((x) => [x.student.id, x]));
    for (const g of all) if (norm(g.title).includes(norm(q))) for (const s of g.students) if (!s.gone && !hit.has(s.id)) hit.set(s.id, { student: s, group: g }); // «16» → вся 16 группа
    out.innerHTML = hit.size
      ? [...hit.values()].map(({ student: s, group: g }) => row(s, g.title + (s.gone ? ' · ушёл' : ''))).join('')
      : '<p class="mg-none">Никого не нашли. Проверьте букву или наберите цифры телефона.</p>';
  };
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = out.querySelector('a.mg-name'); if (a) location.hash = a.getAttribute('href'); } });
  draw();
  if (matchMedia('(pointer: fine)').matches) input.focus();
}

// ───────── Ученики: карточка
const STATUS = { present: ['был', 'green'], partial: ['был частично', 'orange'], excused: ['отпросился', ''], absent: ['не был', 'red'] };
const age = (iso) => { if (!iso) return null; const b = new Date(iso), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return a; };
const DAYS = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export async function renderCard(id) {
  let c;
  try { c = await api('/api/manager/students/' + encodeURIComponent(id)); } catch (e) { return fail(e); }
  const s = c.student, a = c.attendance, t = c.tests;
  const counted = a.present + a.partial + a.absent;
  const sched = c.group.schedule.map((x) => DAYS[x.d] + ' ' + x.t).join(', ');
  const summary = [
    `${s.fullName}, ${c.group.title}${c.group.teacher ? ' (преподаватель ' + c.group.teacher + ')' : ''}`,
    counted ? `Посещаемость: ${a.percent}%, был на ${a.present + a.partial} из ${counted} занятий${a.excused ? ', отпрашивался ' + a.excused : ''}` : 'Посещаемость: занятий ещё не было',
    t.total ? `Тесты после уроков: сдано ${t.passed} из ${t.total}${t.avg !== null ? ', средний результат ' + t.avg + '%' : ''}` : '',
    c.next ? `Следующее занятие: ${date(c.next.at)}, ${time(c.next.at)}${c.next.title ? ', ' + c.next.title : ''}` : '',
  ].filter(Boolean).join('\n');
  const more = (m) => [m.status === 'present' && m.late ? `опоздал на ${m.lateMin} мин` : '', m.status === 'present' && m.place === 'online' ? 'онлайн' : '', m.reason || ''].filter(Boolean).join(', ');
  app.innerHTML = `<main class="tq-page mg-page" id="mgCard">
    <a class="mg-back" href="#/students">← Ученики</a>
    <header class="mg-head">
      <h1 class="title">${esc(s.fullName)}</h1>
      <p>${esc(c.group.title)}${c.group.teacher ? ' · ' + esc(c.group.teacher) : ''} · ${s.mode === 'online' ? 'онлайн' : 'очно'}${sched ? ' · ' + esc(sched) : ''}${s.archived ? ' ' + pill('ушёл', 'red') : ''}</p>
      <div class="mg-acts">${wa(s.phone, 'Ученику')}${wa(s.parentPhone, 'Родителю')}<button type="button" class="btn" id="mgCopy">Скопировать сводку</button></div>
    </header>
    <div class="mg-grid">
      <section class="card"><h2>Посещаемость</h2>
        ${counted ? `<p class="mg-big ${a.percent >= 80 ? 'ok' : a.percent >= 60 ? 'mid' : 'bad'}">${a.percent}%</p><p class="muted">был на ${a.present + a.partial} из ${counted} занятий${a.partial ? ` (частично ${a.partial})` : ''}${a.excused ? ` · отпрашивался ${a.excused}` : ''}</p>${a.streak >= 2 ? `<p class="mg-warn">${pill(`пропустил ${a.streak} подряд`, 'red')}</p>` : ''}` : '<p class="muted">Занятий ещё не было.</p>'}
        ${a.last.length ? `<div class="mg-last">${a.last.map((m) => `<div><time>${esc(short(m.at))}</time><span>${esc(lessonShort(m.name))}${more(m) ? `<small>${esc(more(m))}</small>` : ''}</span>${pill(STATUS[m.status]?.[0] || m.status, STATUS[m.status]?.[1])}</div>`).join('')}</div>` : ''}
      </section>
      <section class="card"><h2>Учёба</h2>
        ${t.total ? `<p class="mg-big">${t.passed} из ${t.total}</p><p class="muted">тестов после уроков сдано${t.avg !== null ? ` · средний результат ${t.avg}%` : ''}</p>` : '<p class="muted">Тестов ещё не было.</p>'}
        ${c.attention.length ? `<p class="mg-warn">${esc(c.attention.join(' · '))}</p>` : ''}
        <h3>Следующее занятие</h3>
        <p>${c.next ? `${esc(cap(date(c.next.at)))}, ${time(c.next.at)}${c.next.title ? `<br><span class="muted">${esc(c.next.title)}</span>` : ''}` : '<span class="muted">не запланировано</span>'}</p>
      </section>
      <section class="card"><h2>Контакты</h2>
        <dl class="mg-dl">
          <dt>Телефон</dt><dd>${s.phone ? tel(s.phone) : '<span class="muted">нет: анкета не заполнена</span>'}</dd>
          ${s.birthDate ? `<dt>Дата рождения</dt><dd>${esc(new Date(s.birthDate).toLocaleDateString('ru-RU', { timeZone: 'UTC' }))} · ${age(s.birthDate)} ${plural(age(s.birthDate), 'год', 'года', 'лет')}</dd>` : ''}
          <dt>Родитель</dt><dd>${s.parentName || s.parentPhone ? `${esc(s.parentName || '')} ${s.parentPhone ? tel(s.parentPhone) : ''}` : '<span class="muted">нет</span>'}</dd>
          ${s.since ? `<dt>В группе с</dt><dd>${esc(short(s.since))}</dd>` : ''}
        </dl>
      </section>
    </div>
    <p class="mg-src">Данные на ${esc(new Date(c.updatedAt).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}. Посещаемость считается сама: по трансляции урока и отметке ученика с телефона; короткие проверочные трансляции не считаются.</p>
  </main>`;
  $('#mgCopy').onclick = async () => { try { await navigator.clipboard.writeText(summary); toast('Сводка скопирована: вставьте в WhatsApp'); } catch { toast('Не удалось скопировать'); } };
}
