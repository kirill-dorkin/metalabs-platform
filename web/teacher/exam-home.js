// Кабинет · итоговые тесты: главная — новое тестирование (группа + раздел — и всё), идущие и все тестирования.
import { $, $$, api, esc, codeWindow, inlineCode, toast, confirmDialog, pctClass, gradeOf, fmtTime, fmtLeft, credit, store } from '/app/core.js';
import { checkSessionForm, liveValidate, serverErr, examState, plural } from './exam-form.js';

const app = $('#app');

// ───────────────────────── Главная: новое тестирование (группа + раздел — и всё) и созданные тестирования

export async function renderHome() {
  const [data, groups, ov] = await Promise.all([api('/api/teacher/sessions'), api('/api/teacher/groups'), api('/api/teacher/groups-overview')]);
  const progOf = (id) => ov.find((x) => x.id === id) || null; // программа группы: какие блоки пройдены
  const sessions = data.sessions;
  const exams = examState.exams = data.exams;
  const groupTitle = Object.fromEntries(groups.map((g) => [g.id, g.title]));
  // выбор запоминается: группа и раздел — как в прошлый раз
  let gid = store.get('mle_group');
  if (gid === null || (gid && !groups.some((g) => g.id === gid))) gid = groups[0]?.id || '';
  // старый общий тест (legacy) — только в списке прошлых тестирований, новый по нему не создаётся
  const fresh = exams.filter((b) => !b.legacy);
  let bid = store.get('mle_block');
  if (!fresh.some((b) => b.id === bid)) bid = fresh[fresh.length - 1]?.id;

  const open = sessions.filter((s) => s.status === 'open');
  const row = (s) => `<tr class="clickable" data-id="${s.id}">
      <td><b>${esc(s.groupId && groupTitle[s.groupId] ? groupTitle[s.groupId] : s.title)}</b>${s.groupId && groupTitle[s.groupId] ? '' : ' <span class="muted small">без группы</span>'}</td>
      <td>Блок ${esc(String(exams.find((b) => b.id === s.block)?.block ?? ''))} <span class="muted small lp-hm">· ${esc(s.blockTitle)}</span></td>
      <td class="num accent" style="font-size:15px;letter-spacing:2px">${s.code}</td>
      <td>${s.status === 'open' ? (s.active ? `<span class="pill purple">● проходят: ${s.active}</span>` : '<span class="pill lime"><span class="dot"></span>вход открыт</span>') : '<span class="pill">закрыт</span>'}</td>
      <td class="num">${s.finished}${s.roster.length ? ` <span class="muted">из ${s.roster.length}</span>` : ''}</td>
      <td class="num">${fmtTime(s.createdAt)}</td></tr>`;

  app.innerHTML = `<main class="t-main stack ex-home">
    <div><span class="eyebrow">Итоговые тесты блоков</span><h1 class="title">Итоговое тестирование</h1></div>
    <form class="card ex-new" id="createForm" novalidate>
      <div class="ex-step"><span class="ex-k">1</span><div class="ex-body"><h2>Группа</h2>
        ${groups.length ? `<div class="ex-chips" role="radiogroup" aria-label="Группа">${groups.map((g) => `<button type="button" role="radio" class="lp-chip${g.id === gid ? ' on' : ''}" aria-checked="${g.id === gid}" data-g="${g.id}">${esc(g.title)} <small>· ${g.count} ${plural(g.count, 'ученик', 'ученика', 'учеников')}</small></button>`).join('')}<button type="button" role="radio" class="lp-chip${!gid ? ' on' : ''}" aria-checked="${!gid}" data-g="">Без группы</button></div>
          <p class="note ex-gnote" id="gNote"></p>`
        : '<p class="note">Групп пока нет. <a href="#/groups">Создайте группу</a> — список учеников подставится сам, результат попадёт в журнал группы. Можно и без группы.</p>'}
      </div></div>
      <div class="ex-step"><span class="ex-k">2</span><div class="ex-body"><h2>Раздел</h2>
        <div class="ex-blocks" role="radiogroup" aria-label="Раздел курса">${fresh.map((b) => `<button type="button" role="radio" class="ex-block${b.id === bid ? ' on' : ''}" aria-checked="${b.id === bid}" data-b="${b.id}">
          <span class="ex-bn">Блок ${b.block}</span><b>${esc(b.title)}</b><span class="muted small">${esc(b.lessons)}</span>
          <span class="ex-meta">${b.stats.questions} ${plural(b.stats.questions, 'вопрос', 'вопроса', 'вопросов')} · ${b.stats.practice} с кодом · ${b.duration} мин</span><span class="ex-st"></span></button>`).join('')}</div>
      </div></div>
      <div class="ex-go">
        <button class="action big" id="createBtn">Создать тест и получить код</button>
        <p class="note" id="summary"></p>
      </div>
      <details class="lp-more" id="extra"><summary>Дополнительно: название, время, разные вопросы, список вручную</summary>
        <div class="stack" style="margin-top:14px">
          <label class="field"><span>Название</span><input class="input" name="title" placeholder="подставится: группа · блок · дата"></label>
          <div class="row" style="align-items:flex-end">
            <label class="field" style="width:160px"><span>Минут на тест</span><input class="input" name="durationMin" type="number" min="10" max="240" placeholder=""></label>
            <p class="note" style="flex:1;min-width:200px">Таймер у каждого ученика свой и стартует, когда он нажимает «Начать».</p>
          </div>
          <label class="check-row"><input type="checkbox" name="variants" id="variants"> <span><b>Разные вопросы у соседей</b> — часть вопросов каждому подбирается из запасных; число вопросов и баллы по темам у всех одинаковые. <span id="reserveNote"></span></span></label>
          <label class="field" id="rosterField"><span>Список учеников — ФИО, по одному в строке</span>
            <textarea class="input" name="roster" rows="5" placeholder="Асанова Алина Бакытовна&#10;Иванов Пётр Сергеевич"></textarea>
            <small>С группой список берётся из неё и обновляется сам, пока тест открыт. Кто из списка не пройдёт тест, попадёт в отчёт как «не сдавал».</small></label>
        </div>
      </details>
    </form>

    ${open.length ? `<section><div class="section-head"><h2>Идут сейчас</h2></div><div class="ex-open">${open.map((s) => `<a class="card ex-live" href="#/exams/s/${s.id}">
        <span class="eyebrow" style="margin:0">${esc(s.groupId && groupTitle[s.groupId] ? groupTitle[s.groupId] : s.title)} · блок ${esc(String(exams.find((b) => b.id === s.block)?.block ?? ''))}</span>
        <span class="ex-code">${s.code}</span>
        <span class="muted small">${s.active ? `проходят: <b class="accent">${s.active}</b> · ` : ''}сдали: ${s.finished}${s.roster.length ? ` из ${s.roster.length}` : ''} · открыть →</span></a>`).join('')}</div></section>` : ''}

    <section><div class="section-head"><h2>Все тестирования</h2></div>
    ${sessions.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Группа</th><th>Раздел</th><th>Код</th><th>Статус</th><th>Сдали</th><th>Создано</th></tr></thead><tbody>
      ${sessions.map(row).join('')}</tbody></table></div>` : '<div class="card empty-state">Пока нет тестирований — выберите группу и раздел выше.</div>'}
    </section>
  </main>`;

  const f = $('#createForm');
  // раздел для группы: можно, только если группа прошла все уроки блока и тест этого блока у неё не открыт
  const blockState = (g, b) => {
    if (!g) return { ok: true, text: '' };
    const p = progOf(g.id);
    if (!p) return { ok: true, text: '' };
    if (!p.set) return { ok: false, text: 'место группы в программе не задано' };
    // тест открывается после всех уроков своих разделов (HTML&CSS, Git, JS+TS…)
    const ts = b.tracks.map((id) => p.tracks.find((t) => t.id === id)).filter(Boolean);
    const done = ts.reduce((s, t) => s + t.done, 0), total = ts.reduce((s, t) => s + t.total, 0);
    const openS = open.find((s) => s.groupId === g.id && s.block === b.id);
    if (done < total) return { ok: false, text: `группа прошла ${done} из ${total} уроков` };
    if (openS) return { ok: false, text: 'уже открыт — код ' + openS.code, open: openS };
    return { ok: true, text: '✓ блок пройден' };
  };
  const pickBlock = () => {
    const g = groups.find((x) => x.id === gid);
    if (blockState(g, exams.find((x) => x.id === bid)).ok) return;
    const good = fresh.filter((b) => blockState(g, b).ok);
    if (good.length) bid = good[good.length - 1].id;
  };
  pickBlock();
  const paint = () => {
    const g = groups.find((x) => x.id === gid);
    const b = exams.find((x) => x.id === bid);
    f.querySelectorAll('[data-b]').forEach((el) => {
      const st = blockState(g, exams.find((x) => x.id === el.dataset.b));
      el.classList.toggle('ex-off', !st.ok); el.setAttribute('aria-disabled', !st.ok);
      el.querySelector('.ex-st').textContent = st.text;
    });
    const cur = blockState(g, b);
    document.getElementById('createBtn').disabled = !cur.ok;
    $$('[data-g]', f).forEach((el) => { el.classList.toggle('on', el.dataset.g === gid); el.setAttribute('aria-checked', el.dataset.g === gid); });
    $$('[data-b]', f).forEach((el) => { el.classList.toggle('on', el.dataset.b === bid); el.setAttribute('aria-checked', el.dataset.b === bid); });
    if ($('#gNote')) {
      $('#gNote').innerHTML = !g ? 'Без группы: ученики вводят ФИО, список можно задать в «Дополнительно».'
        : g.count ? `В списке ${g.count} ${plural(g.count, 'ученик', 'ученика', 'учеников')} — ученики войдут по своему коду ученика, в отчёте будет видно, кто не сдавал. <a href="#/groups/${g.id}">Ученики группы →</a>`
          : `Список группы пока пуст — ученики введут ФИО сами. Добавьте учеников, и тест подхватит список, пока открыт. <a href="#/groups/${g.id}">Добавить учеников →</a>`;
    }
    $('#rosterField').classList.toggle('hidden', !!g);
    f.durationMin.placeholder = String(b.duration);
    const v = $('#variants');
    v.disabled = !b.stats.reserve;
    if (!v.dataset.touched) v.checked = !!b.stats.reserve;
    $('#reserveNote').textContent = b.stats.reserve ? `Запасных вопросов: ${b.stats.reserve}.` : 'В этом блоке запасных вопросов нет.';
    $('#summary').innerHTML = !cur.ok
      ? (cur.open ? `${esc(g.title)}: тест «${esc(b.title)}» уже идёт. <a href="#/exams/s/${cur.open.id}">Открыть его →</a>` : `${esc(g.title)}: «${esc(b.title)}» ещё нельзя — ${esc(cur.text)}. Итоговый тест — после всех уроков раздела. <a href="#/groups/${g.id}">Программа группы →</a>`)
      : `${g ? `<b>${esc(g.title)}</b>` : 'Без группы'} · блок ${b.block} «${esc(b.title)}» · ${f.durationMin.value || b.duration} мин${v.checked ? ' · разные вопросы у соседей' : ''}. <a href="#/bank/exam/${b.id}">Вопросы и ответы →</a>`;
  };
  f.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]'); if (g) { gid = g.dataset.g; store.set('mle_group', gid); pickBlock(); paint(); return; }
    const b = e.target.closest('[data-b]'); if (b) { bid = b.dataset.b; store.set('mle_block', bid); paint(); }
  });
  $('#variants').addEventListener('change', (e) => { e.target.dataset.touched = '1'; paint(); });
  f.durationMin.addEventListener('input', paint);
  paint();
  liveValidate(f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!checkSessionForm(f)) return;
    const body = { block: bid, groupId: gid || '', variants: $('#variants').checked };
    if (f.title.value.trim()) body.title = f.title.value.trim();
    else if (!gid) body.title = `Итоговый тест «${exams.find((x) => x.id === bid).title}» · ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}`;
    if (f.durationMin.value) body.durationMin = f.durationMin.value;
    if (!gid) body.roster = f.roster.value;
    $('#createBtn').disabled = true;
    try {
      const s = await api('/api/teacher/sessions', { method: 'POST', body });
      location.hash = `#/exams/s/${s.id}`;
    } catch (ex) { $('#extra').open = true; serverErr(f, ex); $('#createBtn').disabled = false; }
  };
  app.querySelector('tbody')?.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-id]');
    if (tr) location.hash = `#/exams/s/${tr.dataset.id}`;
  });
}

