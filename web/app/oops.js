// Ошибки страниц у учеников — в журнал сайта (26.12, ночная работа: «на 50 часов реально фактически найди задач»).
// Журнал Vercel видел только ответы сервера; ошибка JavaScript в браузере ученика (кнопка не работает, экран пустой) пропадала.
// Сюда: текст ошибки, файл и строка, страница без хвоста адреса; не больше 5 разных за открытие страницы. Читать:
// vercel logs --environment production --query "client error" (docs/HANDBOOK.md §5а)
(function () {
  var sent = 0, seen = {};
  // длинные части адреса (ключи, коды) не уходят: /me/AbCd…/x → /me/:id/x
  var clean = function (s) { return String(s || '').replace(/[?#].*$/, '').replace(/\/[\w-]{16,}/g, '/:id').slice(0, 200); };
  function send(o) {
    var k = o.m + '|' + o.s + '|' + o.l;
    if (sent >= 5 || seen[k]) return;
    seen[k] = 1; sent++;
    var body = JSON.stringify(o);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon('/api/oops', new Blob([body], { type: 'application/json' }))) return;
      fetch('/api/oops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () { /* нет сети */ });
    } catch (e) { /* не мешаем странице */ }
  }
  addEventListener('error', function (e) {
    if (!e.message || /^Script error\.?$/.test(e.message)) return; // чужой скрипт (расширение браузера): подробностей нет
    send({ m: String(e.message).slice(0, 300), s: clean(e.filename), l: e.lineno || 0, c: e.colno || 0, p: clean(location.pathname) });
  });
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason, at = r && r.stack ? String(r.stack).split('\n')[1] || '' : '';
    send({ m: ('promise: ' + (r && r.message ? r.message : String(r))).slice(0, 300), s: clean(at.trim()), l: 0, c: 0, p: clean(location.pathname) });
  });
})();
