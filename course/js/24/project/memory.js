// Готово заранее: пример в памяти браузера и окошко внизу, которое её показывает
{
  // на сайте курса память живёт только до обновления страницы, поэтому переносим её через window.name
  if (window.name.startsWith("{")) {
    Object.entries(JSON.parse(window.name)).forEach(([key, value]) => localStorage.setItem(key, value));
    window.name = "";
  }

  // первый запуск: кладём в память пример
  if (localStorage.getItem("marks") === null) {
    const week = ["Вода-Пн", "Вода-Вт", "Вода-Ср", "Вода-Чт", "Вода-Сб", "Зарядка-Пн", "Зарядка-Ср", "Зарядка-Пт",
      "Чтение-Вт", "Чтение-Ср", "Чтение-Чт", "Чтение-Вс", "Код-Пн", "Код-Вт", "Код-Чт", "Код-Пт"];
    localStorage.setItem("marks", JSON.stringify(week));
    localStorage.setItem("name", "Айпери");
    localStorage.setItem("record", "12");
  }

  // невидимые знаки: длинная строка переносится после запятой, а не посреди слова
  const wrap = (text) => text.replaceAll(",", ",\u200b").replaceAll("-", "-\u2060");
  const show = () => document.querySelectorAll("[data-key]").forEach((cell) => {
    cell.textContent = wrap(localStorage.getItem(cell.dataset.key) ?? "null");
  });
  show();
  setInterval(show, 200);

  document.querySelector("#reload").addEventListener("click", () => {
    const all = {};
    for (let i = 0; i < localStorage.length; i++) all[localStorage.key(i)] = localStorage.getItem(localStorage.key(i));
    window.name = JSON.stringify(all);
    location.reload();
  });
}
