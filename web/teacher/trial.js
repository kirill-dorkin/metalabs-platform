// Кабинет · «Пробный урок» (#/trials, 28.11, docs/UX.md §5з22). Кирилл: «"Записать на пробный урок" ненужная функция… надо, чтобы
// была возможность провести пробный урок… по ml-free… учитель о себе инфу мог дописать… через CRM записывают, а по презентации чтобы
// фактически сколько приходило считалось». Три блока, сверху вниз — по тому, как часто нужны:
//   «Провести пробный урок» — одна главная кнопка: открывает презентацию ml-free; урок учитель начинает в ней сам (у менеджера блока нет: он урок не ведёт);
//   «Кто пришёл» — показы и гости, пришедшие по короткой ссылке /p/код (24.12, без QR). Учитель — свои показы и имена; руководитель, владелец, менеджер — все и телефоны;
//   «О себе» — слайд знакомства в презентации (имя, подпись, рассказ, ссылки), «Посмотреть слайд».
// 02.12 (Кирилл по снимку страницы): показ появляется в «Кто пришёл», только когда учитель начал урок, а не открыл презентацию;
// «Кто пришёл» и «О себе» стоят рядом, слева и справа: «чтобы не было так много бесполезного пустого пространства. Так и в
// 100vh можно будет на компах уложиться» (docs/UX.md §5з41)
import { $, api, esc, toast } from '/app/core.js';
import { formatPhone } from '/app/validate.js';

const app = $('#app');
const TZ = 'Asia/Bishkek', DAY = 864e5;
const when = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const hm = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const people = (n) => n + ' ' + plural(n, 'человек', 'человека', 'человек');

// записанные CRM (29.11): у показа «записаны N, из них пришли K»; не пришедшие — строками с телефоном (менеджер позвонит)
function show(s, all, signups) {
  const n = s.guests.length, mine = signups.filter((x) => x.show === s.code), came = mine.filter((x) => x.came).length;
  const phones = new Set(mine.map((x) => x.phone).filter(Boolean)), missed = mine.filter((x) => x.came === false);
  const tel = (p) => (p ? `<a class="mg-tel" href="tel:+${esc(p)}">${esc(formatPhone(p))}</a>` : '');
  return `<div class="mg-lesson"><div class="mg-lesson-h"><time>${esc(when(s.at))}</time>${all ? `<b>${esc(s.teacher)}</b>` : ''}<span></span>
      <span class="pill${n ? ' green' : ''}">${n ? 'пришли ' + n : 'никто не пришёл'}</span></div>
    ${mine.length ? `<p class="tr-sum">Записаны ${mine.length}, из них пришли ${came}</p>` : ''}
    ${s.guests.map((g) => `<div class="mg-row"><span class="mg-who"><b>${esc(g.name)}</b><small>${esc('отметка в ' + hm(g.at) + (mine.length && g.phone && !phones.has(g.phone) ? ' · без записи' : ''))}</small></span>${tel(g.phone)}</div>`).join('')}
    ${missed.map((x) => `<div class="mg-row tr-missed"><span class="mg-who"><b>${esc(x.name)}</b><small>записан(а), не пришёл</small></span>${tel(x.phone)}</div>`).join('')}</div>`;
}
// записанные без показа в их день (пробный не провели или провели без платформы) и записанные на ближайшие дни
function others(list) {
  const day = (t) => new Date(t).toLocaleDateString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', weekday: 'short' });
  const soon = list.filter((x) => !x.show && x.came === null), lost = list.filter((x) => !x.show && x.came === false);
  const rows = (xs) => xs.map((x) => `<div class="mg-row"><span class="mg-who"><b>${esc(x.name)}</b><small>${esc(day(x.at))}</small></span>${x.phone ? `<a class="mg-tel" href="tel:+${esc(x.phone)}">${esc(formatPhone(x.phone))}</a>` : ''}</div>`).join('');
  return (soon.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>Записаны вперёд</b><span>${soon.length}</span></div>${rows(soon)}</div>` : '')
    + (lost.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>Показа не было</b><span>записаны: ${lost.length}</span></div>${rows(lost)}</div>` : '');
}

export async function render() {
  const manager = window.MLU?.role === 'manager';
  const at = location.pathname;
  let data, me = null;
  try { [data, me] = await Promise.all([api(manager ? '/api/manager/trials' : '/api/teacher/trials'), manager ? null : api('/api/teacher/about')]); }
  catch (e) { if (at !== location.pathname) return; if (e.status === 401) dispatchEvent(new Event('teacher-auth-lost')); app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  if (at !== location.pathname) return; // ответ пришёл, когда человек уже на другой странице
  const month = data.shows.filter((s) => s.at > data.now - 30 * DAY), came = month.reduce((a, s) => a + s.guests.length, 0);
  app.innerHTML = `<main class="tq-page mg-page" id="trialPage">
    ${manager ? '' : `<section class="card mg-form" id="trialGo">
      <div class="mg-h"><h2>Пробный урок</h2></div>
      <p class="muted" id="trialHow">Презентация «За час сделаем свой сайт». Урок начинаете вы: кнопкой «▶ Начать урок» в презентации, с этой минуты он появится в «Кто пришёл». Гости приходят по короткой ссылке: в презентации «Ссылка для гостей», её можно показать на экране, продиктовать или скопировать и отправить.${me.bio ? '' : ' На слайде знакомства пока только ваше имя: напишите о себе в блоке «О себе».'}</p>
      <div class="trial-go"><button type="button" class="btn main big" data-go>Провести пробный урок</button><a class="text-btn" href="/free/01/" target="_blank" rel="noopener">Посмотреть презентацию</a></div>
    </section>`}
    <div class="trial-cols">
    <section class="pairs-card" id="trialShows">
      <div class="mg-h"><h2>Кто пришёл</h2>${month.length ? `<span class="muted">За 30 дней: ${people(came)} на ${month.length} ${plural(month.length, 'пробном', 'пробных', 'пробных')}</span>` : ''}</div>
      ${others(data.signups || [])}
      ${data.shows.length ? data.shows.map((s) => show(s, data.all, data.signups || [])).join('') : '<p class="mg-none">Пробных пока не было. Проведённый урок и гости, которые открыли ссылку, появятся здесь сами.</p>'}
    </section>
    ${manager ? '' : `<form class="card mg-form" id="aboutForm" novalidate>
      <div class="mg-h"><h2 title="Слайд знакомства в начале пробного: гости видят, кто ведёт урок">О себе</h2><a class="text-btn" href="/free/01/#slide-3" target="_blank" rel="noopener">Посмотреть слайд</a></div>
      <div class="mg-fields">
        <label class="field"><span>Имя на слайде</span><input class="input" name="name" maxlength="40" value="${esc(me.name)}" autocomplete="name"></label>
        <label class="field"><span>Подпись под именем</span><input class="input" name="role" maxlength="60" value="${esc(me.role)}"></label>
      </div>
      <label class="field"><span>Что гости увидят на слайде знакомства</span><textarea class="input" name="bio" rows="2" maxlength="600" placeholder="Где учились, что делали, что покажете сегодня">${esc(me.bio)}</textarea></label>
      <div class="mg-fields">
        <label class="field"><span>Instagram</span><input class="input" name="instagram" maxlength="200" value="${esc(me.instagram)}" placeholder="@имя или ссылка" autocapitalize="none"></label>
        <label class="field"><span>Сайт</span><input class="input" name="site" maxlength="200" value="${esc(me.site)}" placeholder="https://…" autocapitalize="none" inputmode="url"></label>
      </div>
      <div class="trial-go"><button type="submit" class="btn">Сохранить</button><span class="mg-err" id="aboutErr" hidden></span></div>
    </form>`}
    </div>
  </main>`;
  if (manager) return;
  $('[data-go]').onclick = async (e) => {
    const b = e.currentTarget; // после await у события currentTarget уже пуст: кнопка оставалась выключенной
    b.disabled = true;
    try { location.href = '/free/01/?live=' + encodeURIComponent((await api('/api/teacher/trial', { method: 'POST' })).code); }
    catch (x) { toast(x.message); b.disabled = false; }
  };
  const form = $('#aboutForm'), err = $('#aboutErr');
  form.onsubmit = async (e) => {
    e.preventDefault();
    form.querySelectorAll('.invalid').forEach((i) => i.classList.remove('invalid'));
    const sent = Object.fromEntries(['name', 'role', 'bio', 'instagram', 'site'].map((k) => [k, form[k].value]));
    try {
      const v = await api('/api/teacher/about', { method: 'PUT', body: sent });
      for (const k of ['name', 'role', 'bio', 'instagram', 'site']) if (form[k].value === sent[k]) form[k].value = v[k]; // дописали, пока сохранялось, — не стирать; остальное как сохранилось: @имя → ссылка, пустая подпись → по умолчанию
      err.hidden = true;
      toast('Сохранено: так будет на слайде знакомства');
    } catch (x) { err.textContent = x.message; err.hidden = false; form[x.field]?.classList.add('invalid'); form[x.field]?.focus(); }
  };
}
