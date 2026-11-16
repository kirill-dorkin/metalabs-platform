// Ссылка для саппорта: кто был на занятии в классе, кто онлайн, кого не было (server/services/share.js)
const app = document.getElementById('app');
const key = new URLSearchParams(location.search).get('k') || '';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hm = (ms) => new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
let data = null;

function groupsOf(d) {
  const here = d.students.filter((s) => s.status === 'present' || s.status === 'partial');
  return {
    cls: here.filter((s) => s.place === 'class'),
    onl: here.filter((s) => s.place !== 'class'),
    exc: d.students.filter((s) => s.status === 'excused'),
    abs: d.students.filter((s) => s.status === 'absent'),
  };
}
// гость: где был, сколько минут, контакт (если оставил)
const guestNote = (x) => [x.place === 'class' ? 'в классе' : 'онлайн', x.minutes ? x.minutes + ' мин' : '', x.contact ? 'контакт: ' + x.contact : ''].filter(Boolean);
const notes = (s) => [s.late ? `опоздал на ${s.lateMin} мин` : '', s.left ? 'ушёл раньше' : '', s.manual ? 'отмечен преподавателем' : ''].filter(Boolean);

function text(d) {
  const g = groupsOf(d);
  const line = (s, more = []) => { const x = [...more, ...notes(s)]; return `• ${s.name}${x.length ? ' — ' + x.join(', ') : ''}`; };
  const out = [`${d.group ? d.group + ' · ' : ''}${d.lesson}`, `${day(d.startedAt)}, ${hm(d.startedAt)}${d.live ? ' (урок идёт)' : '–' + hm(d.endedAt)}`,
    `На уроке: ${d.totals.here}${d.totals.roster ? ' из ' + d.totals.roster : ''} (в классе ${d.totals.inClass}, онлайн ${d.totals.online})`];
  if (g.cls.length) out.push('', 'В классе (офлайн):', ...g.cls.map((s) => line(s)));
  if (g.onl.length) out.push('', 'Онлайн:', ...g.onl.map((s) => line(s, [`${s.minutes} мин${s.status === 'partial' ? ', частично' : ''}`])));
  if (g.exc.length) out.push('', 'Отпросились:', ...g.exc.map((s) => line(s, s.reason ? ['«' + s.reason + '»'] : [])));
  if (g.abs.length) out.push('', d.live ? 'Ещё нет:' : 'Не были:', ...g.abs.map((s) => line(s)));
  if (d.guests.length) out.push('', 'Гости (вошли без кода — проверить в CRM):', ...d.guests.map((x) => `• ${x.name} — ${guestNote(x).join(', ')}`));
  return out.join('\n');
}

function section(title, color, list, more = () => []) {
  if (!list.length) return '';
  return `<section class="sh-sec"><h2><i class="dot-c" style="background:${color}"></i>${esc(title)} <small>${list.length}</small></h2><ul class="sh-list">${list.map((s) => {
    const m = [...more(s), ...notes(s)];
    return `<li><span class="n">${esc(s.name)}</span>${m.length ? `<span class="d${s.late || s.left || s.status === 'partial' ? ' warn' : ''}">${esc(m.join(' · '))}</span>` : ''}</li>`;
  }).join('')}</ul></section>`;
}

function render(d) {
  const g = groupsOf(d), t = d.totals;
  document.title = `${d.group || 'Занятие'} · посещаемость`;
  app.innerHTML = `<span class="eyebrow">MetaLabs · посещаемость занятия</span>
    <h1>${esc(d.group || 'Занятие')}</h1>
    <p class="sh-when">${esc(d.lesson)}</p>
    <p class="sh-when">${esc(day(d.startedAt))}, ${esc(hm(d.startedAt))}${d.live ? ' — урок идёт' : '–' + esc(hm(d.endedAt))}</p>
    <div class="sh-big">
      <div><b>${t.inClass}</b><span>в классе (офлайн)</span></div>
      <div><b>${t.online}</b><span>онлайн</span></div>
      ${t.roster ? `<div><b>${t.absent}</b><span>${d.live ? 'ещё нет' : 'не были'}</span></div>` : ''}
    </div>
    <div class="sh-act"><button type="button" class="action" id="copy">Скопировать списком</button><span class="muted small" id="copied"></span></div>
    ${section('В классе (офлайн)', 'var(--lime)', g.cls)}
    ${section('Онлайн', '#8ec5ff', g.onl, (s) => [`${s.minutes} мин${s.status === 'partial' ? ', частично' : ''}`])}
    ${section('Отпросились', 'var(--purple)', g.exc, (s) => (s.reason ? ['«' + s.reason + '»'] : []))}
    ${section(d.live ? 'Ещё нет' : 'Не были', 'var(--red)', g.abs)}
    ${d.guests.length ? section('Гости урока — вошли без кода', 'var(--muted)', d.guests, guestNote) : ''}
    ${!d.students.length ? '<p class="muted" style="margin-top:24px">На занятии пока никто не отметился.</p>' : ''}
    <p class="sh-note">В классе — устройство ученика было в Wi-Fi класса. Онлайн — подключался из дома; рядом — сколько минут был на уроке. ${t.roster ? '' : 'Список группы на платформе ещё не заполнен — ученики вписали фамилию и имя сами, поэтому «не были» не показано. '}${d.guests.length ? 'Гости — вошли без кода ученика: не из группы или ученик ещё без анкеты; проверьте по CRM. ' : ''}Ссылка действует до ${esc(hm(d.expiresAt))}.</p>`;
  document.getElementById('copy').onclick = async () => {
    const tx = text(d);
    try { await navigator.clipboard.writeText(tx); document.getElementById('copied').textContent = 'Скопировано'; } catch { prompt('Скопируйте:', tx); }
  };
}

async function load() {
  let r;
  try { r = await fetch('/api/share/' + encodeURIComponent(key), { cache: 'no-store' }); } catch { if (!data) app.innerHTML = '<p class="sh-err">Нет связи — обновите страницу.</p>'; setTimeout(load, 15000); return; }
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    app.innerHTML = `<span class="eyebrow">MetaLabs · посещаемость занятия</span><h1 class="sh-err">${esc(e.error || 'Ссылка не найдена')}</h1>`;
    return;
  }
  data = await r.json();
  render(data);
  if (data.live) setTimeout(load, 20000); // урок ещё идёт — список обновляется сам
}
load();
