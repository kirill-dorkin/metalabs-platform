// «Дерево навыков» (#/program/tree): раздел → урок → навык; у навыка видно, на чём он стоит и что открывает.
// Данные считает движок (engine/kit/tree.js), страница их только показывает. Причины элементов: docs/UX.md §5з4.
// Список, а не схема со стрелками: у навыка бывает две основы, а разделов восемь, схема на телефоне не читается.
import { $, api, esc, credit } from '/app/core.js';

let T = null, tab = '';
const STEPS = [['pick', 'узнать'], ['build', 'собрать'], ['write', 'написать']];

const refs = (list) => list.map((r) => `<button type="button" class="sk-ref" data-sk="${esc(r.id)}">${esc(r.title)}${r.lesson ? ` <small>${esc(r.lesson)}</small>` : ''}</button>`).join(' ');
const line = (name, html) => (html ? `<dt>${name}</dt><dd>${html}</dd>` : '');

function skillHtml(s) {
  const stands = s.needs.map((r) => esc(r.title) + (r.lesson ? ` (${esc(r.lesson)})` : '')).join(', ');
  const introduces = [...s.tags.map((t) => `<code class="mono">&lt;${esc(t)}&gt;</code>`), ...s.terms.map((t) => `<code class="mono">${esc(t)}</code>`)].join(' ');
  return `<details class="sk" data-id="${esc(s.id)}"><summary><b>${esc(s.title)}</b>
      ${s.needs.length ? `<span>стоит на: ${stands}</span>` : '<span><i class="sk-root">начальный навык</i> с него начинают</span>'}</summary>
    <dl>${line('Умеет', esc(s.can || ''))}${line('Ошибка новичка', esc(s.trap || ''))}
      ${line('Стоит на', refs(s.needs))}${s.before.length > s.needs.length ? line(`Всё до него: ${s.before.length}`, refs(s.before)) : ''}
      ${line('Открывает', refs(s.opens))}${line('Вводит', introduces)}
      ${line('Упражнения', STEPS.map(([k, name]) => `${name} ${s.items[k]}`).join(' · '))}
      ${line('Слайды', s.slides ? String(s.slides) : 'нет, навыку учит задание с подсказками')}</dl></details>`;
}

const oldHtml = (l) => `<details class="sk sk-old"><summary><b>${esc(l.name)} · ${esc(l.title)}</b><span>тем теста: ${l.skills.length}</span></summary>
    <ul>${l.skills.map((s) => `<li>${esc(s.title)}</li>`).join('')}</ul></details>`;

function listHtml() {
  const sec = T.sections.find((s) => s.id === tab), fresh = sec.lessons.filter((l) => !l.old), old = sec.lessons.filter((l) => l.old);
  return fresh.map((l) => `<section class="sk-les"><h2>${esc(l.name)} · ${esc(l.title)}<small>навыков: ${l.skills.length}</small></h2><div class="list">${l.skills.map(skillHtml).join('')}</div></section>`).join('')
    + (old.length ? `<section class="sk-les"><h2>Старые уроки<small>навыки не разобраны: связей нет</small></h2><div class="list">${old.map(oldHtml).join('')}</div></section>` : '');
}

export async function render(app) {
  T = T || await api('/api/teacher/kit/tree');
  tab = T.sections.some((s) => s.id === tab) ? tab : T.sections[0].id;
  app.innerHTML = `<main id="course" class="t-main sk-tree">
    <nav class="lp-crumbs" aria-label="Где вы"><a href="#/program">Программа курса</a><span>›</span><b>Дерево навыков</b></nav>
    <p class="about">Навыков в курсе ${T.total}. В дереве ${T.linked}, начальных ${T.roots}. У остальных ${T.total - T.linked} связей нет: это темы тестов старых уроков.</p>
    <div class="pbar"><div class="tabs" id="tabs" role="tablist"></div></div>
    <div id="list"></div>
    <footer>${credit()}</footer></main>`;
  const draw = () => {
    $('#tabs', app).innerHTML = T.sections.map((s) => `<button type="button" role="tab" aria-selected="${s.id === tab}" class="tab${s.id === tab ? ' on' : ''}" data-tab="${esc(s.id)}">${esc(s.name)} <small>${s.linked ? s.linked + ' из ' : ''}${s.total}</small></button>`).join('');
    $('#list', app).innerHTML = listHtml();
  };
  draw();
  app.onclick = (e) => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; draw(); return; }
    const r = e.target.closest('[data-sk]');
    if (!r) return;
    // переход к навыку по связи: открыть его раздел, раскрыть строку и показать её
    const home = T.sections.find((s) => s.lessons.some((l) => l.skills.some((k) => k.id === r.dataset.sk)));
    if (home.id !== tab) { tab = home.id; draw(); }
    const el = [...app.querySelectorAll('details.sk')].find((d) => d.dataset.id === r.dataset.sk);
    el.open = true;
    el.scrollIntoView({ block: 'center' });
    el.querySelector('summary').focus();
  };
}
