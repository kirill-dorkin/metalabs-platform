// Готовая часть: рисует витрину, банку и календарь по вашим переменным из script.js
{
  const $ = (id) => document.getElementById(id);
  const buttons = { sale, gift, spent, perDay };
  const limits = { sale: [0, 50], gift: [0, 15000], spent: [0, 6000], perDay: [50, 1000] };
  const pictures = { велосипед: $("bike").innerHTML, гитара: "🎸", телефон: "📱", ноутбук: "💻", наушники: "🎧", приставка: "🎮", самокат: "🛴", скейтборд: "🛹", камера: "📷", собака: "🐶", кошка: "🐱", машина: "🚗", путешествие: "✈️", кроссовки: "👟", часы: "⌚" };

  const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  const plural = (n, one, few, many) => n + "\u00a0" + (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? few : many);

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    return { dream: read(() => dream), price: read(() => price), saved: read(() => saved), percent: read(() => percent), days: read(() => days), weeks: read(() => weeks), extraDays: read(() => extraDays) };
  }

  function show(now) {
    for (const name in buttons) $(name).textContent = name === "sale" ? buttons.sale + "%" : money(buttons[name]);
    const ready = now.percent >= 100 && now.saved >= now.price;

    // витрина: серая картинка, а поверх неё цветная, открытая на столько процентов, сколько накоплено
    const has = now.dream !== undefined, done = Math.min(100, Math.max(0, now.percent || 0));
    $("empty").hidden = has;
    $("tag").hidden = !has;
    const picture = has ? pictures[String(now.dream).trim().toLowerCase()] || "🎁" : "";
    if ($("art").dataset.dream !== String(now.dream)) {
      $("art").dataset.dream = String(now.dream);
      $("art").querySelectorAll("div").forEach((layer) => { layer.innerHTML = picture; });
    }
    $("art").style.setProperty("--hide", 100 - done + "%");
    $("art").setAttribute("aria-label", has ? now.dream + ", накоплено " + done + "%" : "Витрина пустая");
    $("dream-text").textContent = has ? now.dream : "";
    $("price-text").textContent = now.price === undefined ? "" : money(now.price) + " сом";
    $("percent-text").textContent = now.percent === undefined ? "" : done + "%";
    document.body.classList.toggle("ready", ready);

    // банка: одна монета это 500 сом
    const count = Math.min(42, Math.max(0, Math.ceil((now.saved || 0) / 500))), coins = $("coins");
    while (coins.children.length > count) coins.lastChild.remove();
    while (coins.children.length < count) {
      const i = coins.children.length, row = Math.floor(i / 6);
      const x = 28 + (i % 6) * 18.6 + (row % 2 ? 3 : -1), y = 133 - row * 15.5 - (i % 3) * 1.5;
      const coin = document.createElementNS("http://www.w3.org/2000/svg", "g");
      coin.innerHTML = `<g style="animation-delay:${i * 25}ms"><circle cx="${x}" cy="${y}" r="10.5" fill="#f6b93b" stroke="#b97a12" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="6.5" fill="none" stroke="#d99a24" stroke-width="1.5"/></g>`;
      coins.append(coin);
    }
    $("saved-text").textContent = now.saved === undefined ? "" : money(now.saved) + " сом";

    // календарь: точка это день, столбик это неделя
    const known = now.days !== undefined, total = Math.min(1400, Math.max(0, now.days || 0)), columns = Math.max(15, Math.ceil(total / 7));
    let dots = "";
    for (let i = 0; i < (known ? total : 105); i++) {
      const extra = now.extraDays !== undefined && i >= now.weeks * 7;
      dots += `<circle class="${!known ? "none" : extra ? "extra" : ""}" cx="${Math.floor(i / 7) * 10 + 5}" cy="${(i % 7) * 10 + 5}" r="4"/>`;
    }
    $("calendar").setAttribute("viewBox", "0 0 " + columns * 10 + " 70");
    $("calendar").innerHTML = dots;
    $("days-text").textContent = !known ? "" : ready ? "Мечта сбылась!" : plural(total, "день", "дня", "дней");
    $("weeks-text").textContent = now.weeks === undefined || ready ? "" : plural(now.weeks, "неделя", "недели", "недель") + (now.extraDays ? " и " + plural(now.extraDays, "день", "дня", "дней") : "");
  }

  // Кнопка поменяла числа: запускаем script.js заново, с новыми значениями, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const data = Object.entries(buttons).map(([name, value]) => "let " + name + " = " + value + ";").join("");
    frame.srcdoc = "<script>" + data + "<\/script><script src='" + $("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });

  document.querySelectorAll("[data-of]").forEach((button) => button.addEventListener("click", () => {
    const name = button.dataset.of, [min, max] = limits[name];
    buttons[name] = Math.min(max, Math.max(min, buttons[name] + Number(button.dataset.add)));
    run();
  }));

  // конфетти ждёт, пока мечта сбудется
  $("party").innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i * 7) % 20 / 10}s;background:${["#e4572e", "#f6b93b", "#2b9c8f", "#ff8fa3"][i % 4]}"></i>`).join("");
  show(report());
}
