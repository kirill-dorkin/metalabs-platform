// Ссылка саппорту в WhatsApp — одна для главной, страницы группы и страницы урока (19.11: «должно быть в один клик»).
// m — занятие { id, startedAt, endedAt, live }; group, lesson — названия для текста сообщения. Возвращает время, до которого живёт ссылка.
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

export async function sendToSupport(m, { group = '', lesson = '' } = {}) {
  const w = window.open('', '_blank'); // окно — сразу по нажатию (иначе браузер заблокирует), адрес — после ответа сервера
  try {
    const res = await fetch('/api/teacher/meetings/' + encodeURIComponent(m.id) + '/share', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hours: 1 }) });
    const r = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(r.error || 'Ошибка ' + res.status);
    const day = new Date(m.startedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    const msg = `Посещаемость: ${group} · ${lesson}, ${day}${m.live ? '' : ' ' + hm(m.startedAt) + '–' + hm(m.endedAt)}\nКто был в классе, кто онлайн, кого не было:\n${location.origin + r.path}\n(ссылка действует до ${hm(r.expiresAt)})`;
    const wa = 'https://wa.me/' + r.phone + '?text=' + encodeURIComponent(msg);
    if (w) w.location.href = wa; else location.href = wa;
    return r.expiresAt;
  } catch (err) {
    if (w) w.close();
    throw err;
  }
}

export const meetingWhen = (m) => {
  const d = new Date(m.startedAt), today = new Date().toDateString() === d.toDateString();
  const day = today ? 'сегодня' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  return m.live ? `идёт с ${hm(m.startedAt)}` : `${day}, ${hm(m.startedAt)}–${hm(m.endedAt)}`;
};
