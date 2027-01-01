const $ = (s) => document.querySelector(s);
const press = (name) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(name))?.querySelector("button")?.click();
const choose = (v) => { $("#kind").value = v; $("#kind").dispatchEvent(new Event("change", { bubbles: true })); };
// форма ушла без отмены: в браузере страница перезагрузилась бы и всё забыла, поэтому дальше ничего не нажимаем
const gone = (e) => { if (!e.defaultPrevented) window.__gone = true; };
const send = (form) => { if (!window.__gone) $(form + " button").click(); };
// ── HELPERS END ──
window.addEventListener("submit", gone);
press("Ала-Тоо");
press("Бульвар");
press("Ала-Тоо");
press("Перевал");
choose("детский");
choose("горный");
press("Ала-Тоо");
press("Ала-Тоо");
choose("all");
send("#trip");
$("#hours").value = "2"; send("#trip");
$("#hours").value = "3"; send("#trip");
send("#add");
$("#model").value = "Комета"; $("#price").value = "180"; $("#newKind").value = "городской"; send("#add");
