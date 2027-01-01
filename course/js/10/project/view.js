// Готовая часть: рисует город из переменных, которые посчитал ваш script.js. Переменной ещё нет: место остаётся пустым
{
  const el = (id) => document.getElementById(id);
  const week = [...hours];
  const TREE = '<svg class="tree" viewBox="0 0 40 46"><path d="M18 30h4v16h-4z" fill="#5d3b46"/><circle cx="20" cy="18" r="15" fill="#2f9e77"/><circle cx="15" cy="13" r="8" fill="#48c294"/></svg>';
  const word = (n) => (n % 10 === 1 && n % 100 !== 11 ? "день" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 11 || n % 100 > 14) ? "дня" : "дней");

  el("columns").innerHTML = days.map(() => '<div class="home"><div class="lot"></div>' + TREE + "</div>").join("");
  el("panel").innerHTML = days.map((day, i) => `<div class="day"><b>${day}</b><output></output><button data-day="${i}" data-add="1" aria-label="${day}: на час больше">+</button><button data-day="${i}" data-add="-1" aria-label="${day}: на час меньше">−</button></div>`).join("");

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    return { stars: read(() => stars), towers: read(() => towers), total: read(() => total), average: read(() => average), streak: read(() => streak), plan: read(() => plan) };
  }

  function show(now) {
    const sky = el("sky"), count = Math.min((now.stars || "").length, 500);
    while (sky.children.length > count) sky.lastChild.remove();
    for (let i = sky.children.length; i < count; i++) {
      const star = document.createElement("i"), top = (i * 37.3 + 4) % 72, left = (i * 61.8 + 7) % 100;
      // под заголовком звёзды мешают читать: сдвигаем их вправо
      star.style.cssText = `left:${top < 20 ? 70 + left * 0.3 : left}%;top:${top}%;--s:${2 + (i * 7) % 3}px;animation-delay:${-(i * 13) % 34 / 10}s`;
      sky.append(star);
    }

    [...el("columns").children].forEach((home, i) => {
      const tower = now.towers && now.towers[i], floors = home.getElementsByClassName("floor");
      home.classList.toggle("built", tower !== undefined);
      home.classList.toggle("empty", tower === "");
      while (floors.length > (tower || "").length) floors[floors.length - 1].remove();
      [...(tower || "")].forEach((sign, n) => {
        const fresh = !floors[n], floor = floors[n] || document.createElement("div");
        floor.className = sign === "!" ? "floor hot" : "floor";
        if (fresh) { floor.style.animationDelay = n * 40 + "ms"; home.append(floor); }
      });
    });

    [...el("panel").children].forEach((day, i) => {
      day.querySelector("output").textContent = week[i] + " ч";
      day.classList.toggle("good", i < now.streak);
    });

    const middle = Number.isFinite(now.average);
    el("sumText").textContent = now.total === undefined ? "" : now.total + " ч";
    el("middleText").textContent = now.average === undefined ? "" : middle ? now.average + " ч" : "нет";
    el("rowText").textContent = now.streak === undefined ? "" : now.streak + " " + word(now.streak);
    el("middleLine").classList.toggle("on", middle);
    if (middle) { el("middleLine").style.setProperty("--at", now.average); el("middleLine").firstChild.textContent = "среднее " + now.average + " ч"; }

    const list = now.plan || [];
    el("planTitle").textContent = !now.plan ? "План на новую неделю" : list.length ? `План: норма через ${list.length} ${word(list.length)}` : "Воскресенье в норме, план не нужен";
    el("planDays").innerHTML = days.map((day, i) => (i < list.length ? `<div class="on">${day}<b>${list[i]} ч</b></div>` : "<div></div>")).join("");
  }

  // Кнопка поменяла часы: запускаем script.js заново, с новыми числами, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const data = Object.entries({ days, hours: week, norm }).map(([name, value]) => "const " + name + " = " + JSON.stringify(value) + ";").join("");
    frame.srcdoc = "<script>" + data + "<\/script><script src='" + el("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });
  el("panel").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    week[button.dataset.day] = Math.min(10, Math.max(0, week[button.dataset.day] + Number(button.dataset.add)));
    run();
  });

  show(report());
}
