// Кабинет · база: резервные копии и перенос итоговых тестов из старого сайта ml-program.
import { $, api, esc, confirmDialog } from '/app/core.js';

const app = $('#app');

export async function render() {
  app.innerHTML = `<main class="t-main stack">
    <div><span class="eyebrow">База платформы</span><h1 class="title">Данные и перенос</h1>
      <p class="lead" style="margin-top:12px">Тесты уроков и итоговые тесты хранятся в одной базе. Здесь — резервные копии и перенос результатов со старого сайта итоговых тестов.</p></div>
    <div class="card stack">
      <span class="eyebrow" style="margin:0">Перенос: ml-program → платформа</span>
      <p class="note" id="mStatus">Загрузка…</p>
      <div class="actions">
        <a class="action secondary hidden" href="/api/teacher/admin/backup/source" id="bSource">⬇ Копия старой базы</a>
        <a class="action secondary" href="/api/teacher/admin/backup/target">⬇ Копия базы платформы (всё)</a>
        <button class="action hidden" type="button" id="sync">Перенести / обновить</button>
      </div>
      <p class="mono small hidden" id="mResult"></p>
      <p class="note">Перенос ничего не удаляет: строки со старого сайта добавляются или обновляются по id. Запускать можно сколько угодно раз.</p>
    </div>
  </main>`;
  await loadStatus();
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
