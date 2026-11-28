// Кабинет · «Пробный урок» (#/trials, 28.11, docs/UX.md §5з22). Кирилл: «"Записать на пробный урок" ненужная функция… надо, чтобы
// была возможность провести пробный урок… по ml-free… учитель о себе инфу мог дописать… через CRM записывают, а по презентации чтобы
// фактически сколько приходило считалось». Три блока, сверху вниз — по тому, как часто нужны:
//   «Провести пробный урок» — одна главная кнопка: презентация ml-free с трансляцией (у менеджера блока нет: он урок не ведёт);
//   «Кто пришёл» — показы и гости, отметившиеся по QR со слайда. Учитель — свои показы и имена; руководитель, владелец, менеджер — все и телефоны;
//   «О себе» — слайд знакомства в презентации (имя, подпись, рассказ, ссылки), «Посмотреть слайд». Внизу: заполняют один раз, смотрят редко.
import { $, api, esc, toast } from '/app/core.js';
import { formatPhone } from '/app/validate.js';

const app = $('#app');
const TZ = 'Asia/Bishkek', DAY = 864e5;
const when = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const hm = (t) => new Date(t).toLocaleTimeString('ru-RU', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const people = (n) => n + ' ' + plural(n, 'человек', 'человека', 'человек');

function show(s, all) {
  const n = s.guests.length;
  return `<div class="mg-lesson"><div class="mg-lesson-h"><time>${esc(when(s.at))}</time>${all ? `<b>${esc(s.teacher)}</b>` : ''}<span></span>
      <span class="pill${n ? ' green' : ''}">${n ? 'пришли ' + n : 'никто не пришёл'}</span></div>
    ${s.guests.map((g) => `<div class="mg-row"><span class="mg-who"><b>${esc(g.name)}</b><small>${esc('отметка в ' + hm(g.at))}</small></span>${g.phone ? `<a class="mg-tel" href="tel:+${esc(g.phone)}">${esc(formatPhone(g.phone))}</a>` : ''}</div>`).join('')}</div>`;
}

export async function render() {
  const manager = window.MLU?.role === 'manager';
  let data, me = null;
  try { [data, me] = await Promise.all([api(manager ? '/api/manager/trials' : '/api/teacher/trials'), manager ? null : api('/api/teacher/about')]); }
  catch (e) { app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  const month = data.shows.filter((s) => s.at > data.now - 30 * DAY), came = month.reduce((a, s) => a + s.guests.length, 0);
  app.innerHTML = `<main class="tq-page mg-page" id="trialPage">
    ${manager ? '' : `<section class="card mg-form" id="trialGo">
      <div class="mg-h"><h2>Пробный урок</h2></div>
      <p class="muted">Презентация «За час сделаем свой сайт». Гости отмечаются сами: QR на экране, фамилия, имя и телефон. Записывают на пробный в CRM.</p>
      <div class="trial-go"><button type="button" class="btn main" data-go>Провести пробный урок</button><a class="text-btn" href="/free/01/" target="_blank" rel="noopener">Посмотреть презентацию</a></div>
      ${me.bio ? '' : '<p class="muted small">На слайде знакомства пока только ваше имя: напишите о себе в блоке «О себе» внизу.</p>'}
    </section>`}
    <section class="pairs-card" id="trialShows">
      <div class="mg-h"><h2>Кто пришёл</h2>${month.length ? `<span class="muted">За 30 дней: ${people(came)} на ${month.length} ${plural(month.length, 'пробном', 'пробных', 'пробных')}</span>` : ''}</div>
      ${data.shows.length ? data.shows.map((s) => show(s, data.all)).join('') : '<p class="mg-none">Показов пока не было. Гости появятся здесь сами, когда отсканируют QR на пробном уроке.</p>'}
    </section>
    ${manager ? '' : `<form class="card mg-form" id="aboutForm" novalidate>
      <div class="mg-h"><h2>О себе</h2><a class="text-btn" href="/free/01/#slide-3" target="_blank" rel="noopener">Посмотреть слайд</a></div>
      <p class="muted">Слайд знакомства в начале пробного: гости видят, кто ведёт урок.</p>
      <div class="mg-fields">
        <label class="field"><span>Имя на слайде</span><input class="input" name="name" maxlength="40" value="${esc(me.name)}" autocomplete="name"></label>
        <label class="field"><span>Подпись под именем</span><input class="input" name="role" maxlength="60" value="${esc(me.role)}"></label>
      </div>
      <label class="field"><span>О себе</span><textarea class="input" name="bio" rows="4" maxlength="600" placeholder="Где учились, что делали, что покажете сегодня">${esc(me.bio)}</textarea></label>
      <div class="mg-fields">
        <label class="field"><span>Instagram</span><input class="input" name="instagram" maxlength="200" value="${esc(me.instagram)}" placeholder="@имя или ссылка" autocapitalize="none"></label>
        <label class="field"><span>Сайт</span><input class="input" name="site" maxlength="200" value="${esc(me.site)}" placeholder="https://…" autocapitalize="none" inputmode="url"></label>
      </div>
      <div class="trial-go"><button type="submit" class="btn">Сохранить</button><span class="mg-err" id="aboutErr" hidden></span></div>
    </form>`}
  </main>`;
  if (manager) return;
  $('[data-go]').onclick = async (e) => {
    e.currentTarget.disabled = true;
    try { location.href = '/free/01/?live=' + encodeURIComponent((await api('/api/teacher/trial', { method: 'POST' })).code); }
    catch (x) { toast(x.message); e.currentTarget.disabled = false; }
  };
  const form = $('#aboutForm'), err = $('#aboutErr');
  form.onsubmit = async (e) => {
    e.preventDefault();
    form.querySelectorAll('.invalid').forEach((i) => i.classList.remove('invalid'));
    try {
      const v = await api('/api/teacher/about', { method: 'PUT', body: Object.fromEntries(['name', 'role', 'bio', 'instagram', 'site'].map((k) => [k, form[k].value])) });
      for (const k of ['name', 'role', 'bio', 'instagram', 'site']) form[k].value = v[k]; // как сохранилось: @имя → ссылка, пустая подпись → по умолчанию
      err.hidden = true;
      toast('Сохранено: так будет на слайде знакомства');
    } catch (x) { err.textContent = x.message; err.hidden = false; form[x.field]?.classList.add('invalid'); form[x.field]?.focus(); }
  };
}
