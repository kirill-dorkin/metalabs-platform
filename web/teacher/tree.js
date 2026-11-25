// «Дерево навыков» (#/program/tree): раздел → урок → навык; у навыка видно, на чём он стоит и что открывает.
// Данные считает движок (engine/kit/tree.js), страница их только показывает. Причины элементов: docs/UX.md §5з4.
// Список, а не схема со стрелками: у навыка бывает две основы, а разделов восемь, схема на телефоне не читается.
import { $, api, esc, credit } from '/app/core.js';

let T = null, tab = '';
const STEPS = [['pick', 'узнать'], ['build', 'собрать'], ['write', 'написать']];

export const refs = (list) => list.map((r) => `<button type="button" class="sk-ref" data-sk="${esc(r.id)}">${esc(r.title)}${r.lesson ? ` <small>${esc(r.lesson)}</small>` : ''}</button>`).join(' ');
const line = (name, html) => (html ? `<dt>${name}</dt><dd>${html}</dd>` : '');

export function skillHtml(s) {
  const stands = s.needs.map((r) => esc(r.title) + (r.lesson ? ` (${esc(r.lesson)})` : '')).join(', ');
  const introduces = [...s.tags.map((t) => `<code class="mono">&lt;${esc(t)}&gt;</code>`), ...s.terms.map((t) => `<code class="mono">${esc(t)}</code>`)].join(' ');
  return `<details class="sk" data-id="${esc(s.id)}"><summary><b>${esc(s.title)}</b>
      <span>${s.extra ? '<i class="sk-extra">дополнительный</i> ' : ''}${s.needs.length ? `стоит на: ${stands}` : '<i class="sk-root">начальный навык</i> с него начинают'}</span></summary>
    <dl>${line('Умеет', esc(s.can || ''))}${line('Ошибка новичка', esc(s.trap || ''))}
      ${line('Стоит на', refs(s.needs))}${s.before.length > s.needs.length ? line(`Всё до него: ${s.before.length}`, refs(s.before)) : ''}
      ${line('Открывает', refs(s.opens))}${line('Вводит', introduces)}
      ${line('Упражнения', STEPS.map(([k, name]) => `${name} ${s.items[k]}`).join(' · '))}
      ${line('Слайды', s.slides ? String(s.slides) : s.items.pick + s.items.build + s.items.write ? 'нет, навыку учит задание с подсказками' : 'нет: материалы ещё не написаны')}</dl></details>`;
}

const oldHtml = (l) => `<details class="sk sk-old"><summary><b>${esc(l.name)} · ${esc(l.title)}</b><span>тем теста: ${l.skills.length}</span></summary>
    <ul>${l.skills.map((s) => `<li>${esc(s.title)}</li>`).join('')}</ul></details>`;

function listHtml() {
  const sec = T.sections.find((s) => s.id === tab), fresh = sec.lessons.filter((l) => !l.old), old = sec.lessons.filter((l) => l.old);
  // у урока: сколько навыков обязательных и дополнительных и сколько нужно знать новичку до него (порог входа)
  // у занятия ознакомительной недели вместо «обязательных» сказано «знакомимся»: в первую неделю ничего не требуем (docs/UX.md §5з5)
  const count = (l) => `${l.intro ? 'знакомимся' : 'обязательных'}: ${l.skills.length - l.extra}${l.extra ? ` · дополнительных: ${l.extra}` : ''}${l.entry ? ` · новичку до урока: ${l.entry}` : ''}`;
  // этап: несколько уроков подряд с результатом в конце; с его первого урока удобно входить новичку и объединять группы (docs/UX.md §5з6)
  const stage = (l) => (l.stage?.first ? `<div class="sk-stage"><b>Этап ${l.stage.n} из ${l.stage.of} · ${esc(l.stage.title)}</b><span>К концу этапа: ${esc(l.stage.result)}</span></div>` : '');
  return fresh.map((l) => `${stage(l)}<section class="sk-les"><h2><a href="#/l/${esc(l.id)}">${esc(l.name)} · ${esc(l.title)}</a> <small>${count(l)}</small></h2><div class="list">${l.skills.map(skillHtml).join('')}</div></section>`).join('')
    + (old.length ? `<section class="sk-les"><h2>Старые уроки<small>навыки не разобраны: связей нет</small></h2><div class="list">${old.map(oldHtml).join('')}</div></section>` : '');
}

// сколько занятий занимает раздел: быстро это одно занятие на урок, подробно это ещё занятие на урок с дополнительными навыками
const paceText = (s) => (s.extra ? `Раздел «${s.name}»: быстро это ${s.classes.fast} занятий, только обязательные навыки. Подробно это ${s.classes.full}: у урока с дополнительными навыками второе занятие.` : '');

export async function render(app, query) {
  T = T || await api('/api/teacher/kit/tree');
  tab = T.sections.some((s) => s.id === tab) ? tab : T.sections[0].id;
  const want = query?.get('sk') || ''; // пришли из урока по связи: открыть этот навык
  app.innerHTML = `<main id="course" class="t-main sk-tree">
    <nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа курса</a><span>›</span><b>Дерево навыков</b></nav>
    <p class="about">Навыков в курсе ${T.total}. В дереве ${T.linked}, начальных ${T.roots}. У остальных ${T.total - T.linked} связей нет: это темы тестов старых уроков.</p>
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <p class="about" id="goal"></p>
    <p class="about" id="pace"></p>
    <div id="list"></div>
    <footer>${credit()}</footer></main>`;
  const draw = () => {
    $('#tabs', app).innerHTML = T.sections.map((s) => `<button type="button" role="tab" aria-selected="${s.id === tab}" class="tab${s.id === tab ? ' on' : ''}" data-tab="${esc(s.id)}">${esc(s.name)} <small>${s.linked ? s.linked + ' из ' : ''}${s.total}</small></button>`).join('');
    const sec = T.sections.find((s) => s.id === tab);
    $('#goal', app).textContent = sec.goal || '';
    $('#goal', app).hidden = !sec.goal;
    $('#pace', app).textContent = paceText(sec);
    $('#pace', app).hidden = !sec.extra;
    $('#list', app).innerHTML = listHtml();
  };
  // переход к навыку по связи: открыть его раздел, раскрыть строку и показать её
  const open = (id) => {
    const home = T.sections.find((s) => s.lessons.some((l) => l.skills.some((k) => k.id === id)));
    if (!home) return;
    if (home.id !== tab) { tab = home.id; draw(); }
    const el = [...app.querySelectorAll('details.sk')].find((d) => d.dataset.id === id);
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ block: 'center' });
    el.querySelector('summary').focus();
  };
  draw();
  if (want) open(want);
  app.onclick = (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; draw(); return; }
    const r = e.target.closest('[data-sk]');
    if (r) open(r.dataset.sk);
  };
}
