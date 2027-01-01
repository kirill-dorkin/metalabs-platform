// Готовая часть: рисует сейф и показывает, что решила ваша программа из script.js
{
  const $ = (id) => document.getElementById(id);
  const data = { entered, tries, hour, hasCard, visitor, coins };
  const hours = [14, 18, 23, 9];
  const names = { isRight: "Код верный", isDay: "Сейчас день", isBlocked: "Замок заблокирован", isOpen: "Дверь открыта", isAlarm: "Тревога" };
  let checked = true; // этот набор цифр уже посчитан как попытка

  $("keys").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, "Стереть", 0, "Заново"].map((key) => `<button data-key="${key}">${key}</button>`).join("");
  $("coins").innerHTML = '<button aria-label="Взять монету"></button>'.repeat(10);
  $("answers").innerHTML = Object.entries(names).map(([name, text]) => `<div data-name="${name}"><dt>${text}<code>${name}</code></dt><dd></dd></div>`).join("");

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    return { isRight: read(() => isRight), isDay: read(() => isDay), isBlocked: read(() => isBlocked), isOpen: read(() => isOpen), isAlarm: read(() => isAlarm), triesLeft: read(() => triesLeft), sign: read(() => sign) };
  }

  function show(now) {
    const full = data.entered.length === 4;
    for (const name in names) {
      document.body.classList.toggle(name, Boolean(now[name]));
      const row = document.querySelector(`[data-name="${name}"]`);
      row.dataset.value = now[name] ?? "";
      row.querySelector("dd").textContent = now[name] ?? "";
    }
    document.body.dataset.hour = data.hour;
    $("time").textContent = data.hour + ":00";
    $("digits").textContent = data.entered.padEnd(4, "•");
    $("digits").className = full && now.isRight !== undefined ? (now.isRight ? "good" : "bad") : "";
    $("left").textContent = now.triesLeft === undefined ? "" : "Осталось попыток: " + now.triesLeft;
    $("plate").textContent = now.sign ?? "";
    $("card").setAttribute("aria-pressed", data.hasCard);
    $("coins").inert = !now.isOpen;
    [...$("coins").children].forEach((coin, i) => { coin.style.visibility = i < (data.coins ?? 0) ? "hidden" : ""; });

    // Неверный код: одна попытка потрачена. Открыли впервые: монет взято 0
    const wrong = full && now.isRight === false && !checked;
    if (full) checked = true;
    if (wrong && !now.isBlocked) data.tries += 1;
    const first = now.isOpen && data.coins === null;
    if (first) data.coins = 0;
    if (first || (wrong && !now.isBlocked)) run();
  }

  // Датчики поменялись: запускаем script.js заново, с новыми значениями, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const values = Object.entries(data).map(([name, value]) => "let " + name + " = " + JSON.stringify(value).replace(/</g, "\\u003c") + ";").join("");
    frame.srcdoc = "<script>" + values + "<\/script><script src='" + $("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });

  function press(key) {
    if (key === "Стереть") data.entered = data.entered.length === 4 ? "" : data.entered.slice(0, -1);
    else if (key === "Заново") Object.assign(data, { entered: "", tries: 0, hasCard: false, coins: null });
    else data.entered = (data.entered.length === 4 ? "" : data.entered) + key;
    checked = false;
    run();
  }
  $("keys").addEventListener("click", (event) => { if (event.target.dataset.key) press(event.target.dataset.key); });
  addEventListener("keydown", (event) => {
    if (event.target.id === "visitor" || event.ctrlKey || event.metaKey) return;
    if (/^\d$/.test(event.key)) press(event.key);
    if (event.key === "Backspace") press("Стереть");
  });
  $("coins").addEventListener("click", (event) => { if (event.target.matches("button")) { data.coins += 1; run(); } });
  $("time").addEventListener("click", () => { data.hour = hours[(hours.indexOf(data.hour) + 1) % hours.length]; run(); });
  $("card").addEventListener("click", () => { data.hasCard = !data.hasCard; run(); });
  $("visitor").addEventListener("input", () => { data.visitor = $("visitor").value.trim(); run(); });

  show(report());
}
