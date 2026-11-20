// Тема до отрисовки (без мигания): выбор преподавателя (ml_theme: light | dark) или как в системе.
(function () {
  var t = null;
  try { t = localStorage.getItem('ml_theme'); } catch (e) { /* без хранилища — как в системе */ }
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.classList.add(t);
})();
