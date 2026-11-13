// Посещаемость на странице урока у ученика (ссылка группы). Подключает движок презентаций: <script src="/app/attend.js" data-code data-mode>.
// 1) Один раз: «Кто вы?» — ученик нажимает на своё ФИО в списке группы (браузер запоминает выбранную запись ученика).
// 2) Пока урок открыт — раз в 30 секунд «я здесь» (+ видна ли вкладка). Сервер сам считает: в классе / онлайн, минуты, опоздание.
// 3) До начала урока — «Не смогу быть на уроке» с причиной.
// Ученик ничего не отмечает, преподаватель — тоже.
(function () {
  const script = document.currentScript;
  const code = script && script.dataset.code;
  const mode = script && script.dataset.mode; // ready | live | free | closed — на момент открытия
  if (!code || mode === 'closed') return;
  const KEY_SKIP = 'ml_att_skip:' + code;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* приватный режим */ } } };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const device = () => { let d = ls.get('mlp_device'); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); ls.set('mlp_device', d); } return d; };
  const post = (path, body) => fetch('/api/live/' + code + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', keepalive: true })
    .then((r) => r.json().then((d) => (r.ok ? d : Promise.reject(Object.assign(new Error(d.error || 'Ошибка'), d)))));

  const css = document.createElement('style');
  css.textContent = `
  .att-chip{position:fixed;left:14px;top:14px;z-index:9000;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 28px);padding:8px 12px;border-radius:999px;background:#17191ef2;color:#f1f2f4;border:1px solid #353841;font:600 13px/1.3 Inter,system-ui,sans-serif;box-shadow:0 8px 24px #0005}
  .att-chip i{width:8px;height:8px;border-radius:50%;background:#8a8fa0;flex:none}.att-chip.on i{background:#8fe39a;box-shadow:0 0 0 4px #8fe39a33}
  .att-chip button{font:600 12px Inter,system-ui,sans-serif;color:#d7ff6a;background:none;border:0;padding:0 0 0 4px;cursor:pointer;white-space:nowrap}
  .att-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .att-ov{position:fixed;inset:0;z-index:9500;background:#0b0c10cc;display:grid;place-items:center;padding:16px}
  .att-card{width:min(520px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:#f4f2ed;color:#20231d;border-radius:20px;padding:24px;font:15px/1.5 Inter,system-ui,sans-serif;box-shadow:0 30px 80px #0007}
  .att-card h2{margin:0 0 4px;font-size:24px;letter-spacing:-.02em}.att-card p{margin:0 0 14px;color:#5d6455;font-size:14px}
  .att-list{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .att-list button,.att-card .att-go{font:600 15px Inter,system-ui,sans-serif;text-align:left;padding:11px 12px;border-radius:12px;border:1.5px solid #d4d8cb;background:#fff;color:#20231d;cursor:pointer}
  .att-list button:hover{border-color:#20231d}
  .att-card input,.att-card textarea{width:100%;box-sizing:border-box;font:15px Inter,system-ui,sans-serif;padding:11px 12px;border-radius:12px;border:1.5px solid #b9bfae;background:#fff;color:#20231d}
  .att-card .att-go{background:#253018;color:#edffc4;border-color:#253018;text-align:center;width:100%;margin-top:10px}
  .att-card .att-skip{display:block;margin:14px auto 0;background:none;border:0;color:#5d6455;font:13px Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
  .att-err{color:#b4233a;font-size:13px;margin-top:8px;min-height:1em}
  @media (max-width:420px){.att-list{grid-template-columns:1fr}}
  @media (max-width:760px){.att-chip{top:auto;bottom:14px}}`;
  document.head.append(css);

  let group = null, me = null, timer = null, chip = null; // me — { id, name }: запись ученика группы (id пусто, если список группы пуст)

  function overlay(html) {
    const ov = document.createElement('div');
    ov.className = 'att-ov';
    ov.innerHTML = '<div class="att-card" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.append(ov);
    return ov;
  }

  // «Кто вы?» — один раз на группу
  function askName() {
    return new Promise((resolve) => {
      const list = group.students.length
        ? '<div class="att-list">' + group.students.map((x) => '<button type="button" data-s="' + esc(x.id) + '">' + esc(x.name) + '</button>').join('') + '</div>'
        : '<input id="attName" placeholder="Фамилия Имя" autocomplete="name"><button class="att-go" type="button" id="attOk">Это я</button>';
      const ov = overlay('<h2>Кто вы?</h2><p>' + esc(group.title) + ' · нажмите на свои фамилию, имя и отчество — так урок засчитается вам. Спросим один раз.</p>' + list
        + '<div class="att-err" id="attErr"></div><button type="button" class="att-skip" id="attSkip">Я не из этой группы</button>');
      const done = (n) => { ov.remove(); resolve(n); };
      ov.addEventListener('click', (e) => {
        const b = e.target.closest('[data-s]');
        if (b) return done(group.students.find((x) => x.id === b.dataset.s));
        if (e.target.id === 'attOk') {
          const v = ov.querySelector('#attName').value.trim();
          if (v.split(/\s+/).length < 2) { ov.querySelector('#attErr').textContent = 'Напишите фамилию и имя.'; return; }
          return done({ id: '', name: v });
        }
        if (e.target.id === 'attSkip') { ls.set(KEY_SKIP, '1'); done(null); }
      });
    });
  }

  function paintChip(state) {
    if (!chip) { chip = document.createElement('div'); chip.className = 'att-chip'; document.body.append(chip); }
    chip.classList.toggle('on', state === 'on');
    const who = '<span>' + esc(me.name) + '</span>';
    if (state === 'on') chip.innerHTML = '<i></i><span>Вы на уроке</span> · ' + who + ' <button type="button" data-a="me">не вы?</button>';
    else if (state === 'excused') chip.innerHTML = '<i></i><span>Вы отпросились</span> · ' + who + ' <button type="button" data-a="me">не вы?</button>';
    else chip.innerHTML = '<i></i><span>Урок скоро начнётся</span> · ' + who + ' <button type="button" data-a="ex">Не смогу быть</button>';
    chip.onclick = (e) => {
      const a = e.target.closest('[data-a]');
      if (!a) return;
      if (a.dataset.a === 'me') { ls.set('ml_me:' + group.title, ''); me = null; start(); }
      if (a.dataset.a === 'ex') askExcuse();
    };
  }

  function askExcuse() {
    const ov = overlay('<h2>Не сможете быть на уроке?</h2><p>' + esc(me.name) + ' · напишите причину — преподаватель увидит, что вы предупредили.</p>'
      + '<textarea id="attReason" rows="3" maxlength="200" placeholder="Например: заболел, у врача"></textarea><div class="att-err" id="attErr"></div>'
      + '<button class="att-go" type="button" id="attSend">Отправить</button><button type="button" class="att-skip" id="attCancel">Отмена</button>');
    ov.addEventListener('click', async (e) => {
      if (e.target.id === 'attCancel' || e.target === ov) return ov.remove();
      if (e.target.id !== 'attSend') return;
      try { await post('/excuse', { studentId: me.id || undefined, name: me.name, reason: ov.querySelector('#attReason').value }); ov.remove(); paintChip('excused'); }
      catch (err) { ov.querySelector('#attErr').textContent = err.message; }
    });
  }

  async function beat() {
    if (!me) return;
    try {
      const r = await post('/beat', { studentId: me.id || undefined, name: me.name, device: device(), visible: document.visibilityState !== 'hidden' });
      if (!chip || !chip.textContent.includes('отпросились') || r.tracking) paintChip(r.tracking ? 'on' : 'wait');
    } catch (err) {
      if (err.field === 'name') { ls.set('ml_me:' + group.title, ''); me = null; start(); } // убрали из группы — спросим снова
    }
  }

  async function start() {
    clearInterval(timer);
    if (ls.get(KEY_SKIP)) return;
    if (!group) {
      try { group = (await (await fetch('/api/live/' + code + '/who', { cache: 'no-store' })).json()).group; } catch (e) { return; }
      if (!group) return; // ссылка без группы — посещаемость не ведётся
    }
    // запомнено: id записи ученика (список группы) или ФИО (если список пуст)
    const saved = ls.get('ml_me:' + group.title) || '';
    me = group.students.length ? group.students.find((x) => x.id === saved) || null : (saved.includes(' ') ? { id: '', name: saved } : null);
    if (!me) me = await askName();
    if (!me) { chip?.remove(); chip = null; return; }
    ls.set('ml_me:' + group.title, me.id || me.name);
    beat();
    timer = setInterval(beat, 30000);
  }
  // вкладку свернули или вернули — сразу сообщаем (так точнее «смотрел»)
  document.addEventListener('visibilitychange', () => { if (me) beat(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
