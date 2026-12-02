// Кабинет · база: резервные копии и перенос итоговых тестов из старого сайта ml-program.
import { $, api, esc, confirmDialog, toast, waiting } from '/app/core.js';

const app = $('#app');

export async function render() {
  app.innerHTML = `<main class="t-main stack">
    <div><span class="eyebrow">База платформы</span><h1 class="title">Данные и перенос</h1>
      <p class="lead" style="margin-top:12px">Тесты уроков и итоговые тесты хранятся в одной базе. Здесь — резервные копии и перенос результатов со старого сайта итоговых тестов.</p></div>
    <div class="card stack">
      <span class="eyebrow" style="margin:0">Перенос: ml-program → платформа</span>
      <div class="note" id="mStatus">${waiting('Загружаю…', true)}</div>
      <div class="actions">
        <a class="action secondary hidden" href="/api/teacher/admin/backup/source" id="bSource">⬇ Копия старой базы</a>
        <a class="action secondary" href="/api/teacher/admin/backup/target">⬇ Копия базы платформы (всё)</a>
        <button class="action hidden" type="button" id="sync">Перенести / обновить</button>
      </div>
      <p class="mono small hidden" id="mResult"></p>
      <p class="note">Перенос ничего не удаляет: строки со старого сайта добавляются или обновляются по id. Запускать можно сколько угодно раз.</p>
    </div>
    <form class="card stack" id="attForm" novalidate>
      <span class="eyebrow" style="margin:0">Пороги: присутствие и «урок пройден»</span>
      <p class="note">«Присутствовал» — про занятие, «прошёл урок» — про результат теста урока (в любое время). Подстройте после первых настоящих уроков — пересчитывать ничего не нужно, статусы считаются при показе.</p>
      <div class="row" style="align-items:flex-end">
        <label class="field" style="width:260px"><span>Онлайн засчитывается как «был», если урок был открыт не меньше, %</span><input class="input" name="presentPercent" type="number" min="10" max="100"></label>
        <label class="field" style="width:260px"><span>«Опоздал» и «ушёл раньше» — если больше, минут</span><input class="input" name="lateMin" type="number" min="1" max="60"></label>
        <label class="field" style="width:260px"><span>Урок пройден, если тест урока сдан не ниже, %</span><input class="input" name="passPercent" type="number" min="10" max="100"></label>
        <button class="action secondary">Сохранить</button>
      </div>
      <p class="note" id="attNote"></p>
    </form>
    <section class="card stack" id="netCard">
      <span class="eyebrow" style="margin:0">Wi-Fi класса</span>
      <p class="note">«В классе» — устройство ученика в той же сети, что ваш ноутбук на уроке. Платформа запоминает сеть сама: адрес, с которого вы вели 2 и больше занятий, — Wi-Fi класса. Если вы вели урок с раздачи телефона или из дома — отметьте этот адрес «не класс».</p>
      <div id="netList">${waiting('Загружаю…', true)}</div>
    </section>
  </main>`;
  await loadStatus();
  loadAttendance();
  loadNetworks();
  $('#attForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try { await api('/api/teacher/settings/attendance', { method: 'PUT', body: { presentPercent: f.presentPercent.value, lateMin: f.lateMin.value, passPercent: f.passPercent.value } }); toast('Пороги сохранены'); loadAttendance(); }
    catch (err) { toast(err.message); }
  };
  $('#sync').onclick = async () => {
    if (!(await confirmDialog({ title: 'Перенести данные?', text: '<p class="note">Сначала скачайте обе копии. Ничего не удаляется; повторный запуск обновит строки.</p>', ok: 'Перенести' }))) return;
    $('#sync').disabled = true;
    try {
      const r = await api('/api/teacher/admin/sync', { method: 'POST' });
      $('#mResult').textContent = `Перенесено: ${r.copied.exam_sessions} тестирований, ${r.copied.exam_attempts} попыток.`;
      await loadStatus();
    } catch (e) { $('#mResult').textContent = e.message; }
    $('#mResult').classList.remove('hidden');
    $('#sync').disabled = false;
  };
}

async function loadStatus() {
  try {
    const s = await api('/api/teacher/admin/status');
    const t = s.target, src = s.source;
    $('#mStatus').innerHTML = (s.sourceConfigured
      ? `Старая база: <b>${src.sessions}</b> тестирований, <b>${src.attempts}</b> попыток. `
      : 'Старая база не подключена (переменная окружения EXAM_SOURCE_DATABASE_URL). ')
      + `На платформе: <b>${t.exam_sessions}</b> тестирований, <b>${t.exam_attempts}</b> попыток итоговых тестов и <b>${t.quiz_attempts}</b> попыток тестов уроков.`;
    $('#bSource').classList.toggle('hidden', !s.sourceConfigured);
    $('#sync').classList.toggle('hidden', !s.sourceConfigured);
  } catch (e) { $('#mStatus').textContent = esc(e.message); }
}

// Wi-Fi класса: адреса пульта на занятиях; «да» / «нет» / «как решит платформа» (2+ занятия)
async function loadNetworks() {
  const box = $('#netList');
  const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const paint = (list) => {
    if (!list.length) { box.innerHTML = '<p class="note">Пока нет: сеть запомнится после первых уроков, начатых на платформе.</p>'; return; }
    box.innerHTML = `<div class="table-wrap"><table class="t"><thead><tr><th>Адрес сети</th><th>Занятий</th><th>Последний раз</th><th>Сейчас</th><th></th></tr></thead><tbody>${list.map((n) => `<tr>
      <td class="mono small">${esc(n.net)}</td><td>${n.meetings}</td><td class="small">${esc(day(n.lastSeen))}</td>
      <td>${n.trusted ? '<span class="pill lime">Wi-Fi класса</span>' : '<span class="pill">не класс</span>'}${n.status !== 'auto' ? ' <span class="muted small">вручную</span>' : ''}</td>
      <td class="small"><button type="button" class="text-btn" data-net="${esc(n.net)}" data-st="yes">класс</button> · <button type="button" class="text-btn" data-net="${esc(n.net)}" data-st="no">не класс</button>${n.status !== 'auto' ? ` · <button type="button" class="text-btn" data-net="${esc(n.net)}" data-st="auto">как решит платформа</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  };
  try { paint(await api('/api/teacher/settings/networks')); } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; return; }
  box.onclick = async (e) => {
    const b = e.target.closest('[data-net]');
    if (!b) return;
    try { paint(await api('/api/teacher/settings/networks', { method: 'PUT', body: { net: b.dataset.net, status: b.dataset.st } })); } catch (err) { box.insertAdjacentHTML('afterbegin', `<p class="error">${esc(err.message)}</p>`); }
  };
}

async function loadAttendance() {
  try {
    const a = await api('/api/teacher/settings/attendance');
    const f = $('#attForm');
    f.presentPercent.value = a.presentPercent;
    f.lateMin.value = a.lateMin;
    f.passPercent.value = a.passPercent;
    $('#attNote').textContent = `По умолчанию: ${a.defaults.presentPercent}%, ${a.defaults.lateMin} минут, ${a.defaults.passPercent}%. Сейчас: онлайн меньше ${a.presentPercent}% занятия — «частично», пришёл позже ${a.lateMin} минут — «опоздал», тест урока от ${a.passPercent}% — «урок пройден».`;
  } catch (e) { $('#attNote').textContent = e.message; }
}
