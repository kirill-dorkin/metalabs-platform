// Кабинет · «Пробный урок» (#/trials, 28.11, docs/UX.md §5з22). Кирилл: «"Записать на пробный урок" ненужная функция… надо, чтобы
// была возможность провести пробный урок… по ml-free… учитель о себе инфу мог дописать… через CRM записывают, а по презентации чтобы
// фактически сколько приходило считалось». Три блока, сверху вниз — по тому, как часто нужны:
//   «Провести пробный урок» — одна главная кнопка: открывает презентацию ml-free; урок учитель начинает в ней сам (у менеджера блока нет: он урок не ведёт);
//   «Пробные уроки» (26.12, было «Кто пришёл» с именами): пробный приходит из CRM временем и числом записавшихся; руководитель, владелец, менеджер
//   выбирают, кто проводит; у каждого — сколько пришло. Учитель видит свои. Показ без записи в CRM — тоже строкой;
//   «О себе» — слайд знакомства в презентации (имя, подпись, рассказ, ссылки), «Посмотреть слайд».
// 02.12 (Кирилл по снимку страницы): показ появляется в «Кто пришёл», только когда учитель начал урок, а не открыл презентацию;
// «Кто пришёл» и «О себе» стоят рядом, слева и справа: «чтобы не было так много бесполезного пустого пространства. Так и в
// 100vh можно будет на компах уложиться» (docs/UX.md §5з41)
import { $, api, esc, toast } from '/app/core.js';

const app = $('#app');
const TZ = 'Asia/Bishkek', DAY = 864e5;
const when = (t) => new Date(t).toLocaleString('ru-RU', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const people = (n) => n + ' ' + plural(n, 'человек', 'человека', 'человек');

// пробный урок одной строкой (26.12, Кирилл: «Кто пришёл не надо указывать… В LMS просто надо выбрать, кто его проведёт и посмотреть,
// сколько пришло»; docs/UX.md §5з65): когда, сколько записалось в CRM, кто проводит (выбор — у руководителя, владельца, менеджера), сколько пришло
function row(x, d) {
  const lead = d.canAssign && x.signed !== null && !x.over
    ? `<select class="input" data-at="${x.at}" aria-label="Кто проводит пробный ${esc(when(x.at))}"><option value="">Кто проводит…</option>${d.teachers.map((t) => `<option value="${esc(t.id)}"${t.id === x.teacherId ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`
    : x.teacher || !x.over ? `<span class="muted">${esc(x.teacher || 'проводящий не выбран')}</span>` : '';
  const st = x.held ? `<span class="pill${x.came ? ' green' : ''}">${x.came ? 'пришли ' + x.came : 'никто не пришёл'}</span>` : x.over ? '<span class="pill">не провели</span>' : '';
  const sub = [x.signed === null ? 'без записи в CRM' : 'записались ' + x.signed, !x.teacherId && x.crmTeacher && !x.over ? 'в CRM: ' + x.crmTeacher : ''].filter(Boolean).join(' · ');
  return `<div class="mg-row tr-row"><span class="mg-who"><b>${esc(when(x.at))}</b><small>${esc(sub)}</small></span>${lead}${st}</div>`;
}

export async function render() {
  const manager = window.MLU?.role === 'manager';
  const at = location.pathname;
  let data, me = null;
  try { [data, me] = await Promise.all([api(manager ? '/api/manager/trials' : '/api/teacher/trials'), manager ? null : api('/api/teacher/about')]); }
  catch (e) { if (at !== location.pathname) return; if (e.status === 401) dispatchEvent(new Event('teacher-auth-lost')); app.innerHTML = `<main class="tq-page mg-page"><div class="callout red">${esc(e.message)}</div></main>`; return; }
  if (at !== location.pathname) return; // ответ пришёл, когда человек уже на другой странице
  const month = data.trials.filter((x) => x.held && x.at > data.now - 30 * DAY), came = month.reduce((a, x) => a + x.came, 0);
  const ahead = data.trials.filter((x) => !x.over), past = data.trials.filter((x) => x.over);
  const part = (title, xs) => (xs.length ? `<div class="mg-lesson"><div class="mg-lesson-h"><b>${title}</b><span>${xs.length}</span></div>${xs.map((x) => row(x, data)).join('')}</div>` : '');
  app.innerHTML = `<main class="tq-page mg-page" id="trialPage">
    ${manager ? '' : `<section class="card mg-form" id="trialGo">
      <div class="mg-h"><h2>Пробный урок</h2></div>
      <p class="muted" id="trialHow">Презентация «За час сделаем свой сайт». Урок начинаете вы: кнопкой «▶ Начать урок» в презентации, с этой минуты он появится в «Кто пришёл». Гости приходят по короткой ссылке: в презентации «Ссылка для гостей», её можно показать на экране, продиктовать или скопировать и отправить.${me.bio ? '' : ' На слайде знакомства пока только ваше имя: напишите о себе в блоке «О себе».'}</p>
      <div class="trial-go"><button type="button" class="btn main big" data-go>Провести пробный урок</button><a class="text-btn" href="/free/01/" target="_blank" rel="noopener">Посмотреть презентацию</a></div>
    </section>`}
    <div class="trial-cols">
    <section class="pairs-card" id="trialShows">
      <div class="mg-h"><h2>Пробные уроки</h2>${month.length ? `<span class="muted">За 30 дней: ${people(came)} на ${month.length} ${plural(month.length, 'пробном', 'пробных', 'пробных')}</span>` : ''}</div>
      ${part('Впереди', ahead)}${part('Прошли', past)}
      ${data.trials.length ? '' : '<p class="mg-none">Пробных пока нет. Их записывает CRM: время и число записавшихся появятся здесь сами, проведённый урок тоже.</p>'}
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
  // кто проводит: выбрал — сохранили, учителю ушло уведомление
  app.onchange = async (e) => {
    const sel = e.target.closest('select[data-at]');
    if (!sel) return;
    sel.disabled = true;
    try { await api('/api/manager/trials/' + sel.dataset.at + '/teacher', { method: 'PUT', body: { teacherId: sel.value || null } }); toast(sel.value ? 'Сохранено: преподавателю пришло уведомление' : 'Проводящий убран'); }
    catch (x) { toast(x.message); render(); } // не сохранилось: на экране снова то, что на сервере
    sel.disabled = false;
  };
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
