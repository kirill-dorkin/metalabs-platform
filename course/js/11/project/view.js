// Готовая часть: рисует героя, силы и лавку по вашему объекту hero и вызывает ваши функции из script.js
{
  const $ = (id) => document.getElementById(id);
  const scene = $("scene");
  const has = {
    hero: typeof hero !== "undefined", train: typeof train !== "undefined", shop: typeof shop !== "undefined",
    buy: typeof buy !== "undefined", power: typeof getPower !== "undefined",
  };
  const stats = {
    health: ["Здоровье", "#dc4450"], attack: ["Атака", "#e8862e"], defense: ["Защита", "#3659b8"],
    magic: ["Магия", "#8b4fc4"], speed: ["Скорость", "#1d8f95"], luck: ["Удача", "#3f9142"],
  };
  const label = (key) => stats[key]?.[0] ?? key;
  let foe = 180;

  // новый элемент: тег, класс и текст. Текст вставляется как текст, не как HTML
  function make(tag, name = "", text = "") {
    const el = document.createElement(tag);
    el.className = name;
    el.textContent = text;
    return el;
  }

  // Вызвать функцию ученика и посмотреть, изменились ли монеты
  function spend(action) {
    const before = hero.coins;
    action();
    render();
    replay(hero.coins === before ? $("coins") : scene.querySelector(".person"), hero.coins === before ? "no" : "hop");
  }
  function replay(el, name) {
    el.classList.remove(name);
    el.getBoundingClientRect();
    el.classList.add(name);
  }

  // картинка товара это та же вещь, что на герое. Длинную (меч) кладём наискосок
  const long = (box) => box.height > box.width * 2;
  function picture(name) {
    const art = [...scene.querySelectorAll("[data-wear]")].find((g) => g.dataset.wear === name);
    if (!art) return make("span", "icon", "🎁");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), copy = art.cloneNode(true), box = art.getBBox();
    copy.removeAttribute("data-wear");
    copy.removeAttribute("transform");
    const size = Math.max(box.width, box.height) * (long(box) ? 0.84 : 1.06), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    svg.setAttribute("viewBox", [cx - size / 2, cy - size / 2, size, size].join(" "));
    if (long(box)) copy.setAttribute("transform", `rotate(45 ${cx} ${cy})`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(copy);
    return svg;
  }

  function drawStats() {
    const mine = has.hero && hero.stats;
    $("stats").replaceChildren(...Object.keys(mine || { a: 0, b: 0, c: 0 }).map((key) => {
      const row = make("div", mine ? "stat" : "stat none"), bar = make("div", "bar"), fill = make("i");
      row.dataset.stat = key;
      row.append(make("span", "", mine ? label(key) : ""), make("b", "", mine ? mine[key] : ""));
      if (mine) {
        fill.style.width = Math.min(100, Math.max(0, mine[key])) + "%";
        fill.style.setProperty("--color", stats[key]?.[1] ?? "#6b5a78");
        bar.append(fill);
      }
      row.append(bar);
      if (mine && has.train) {
        const plus = make("button", "", "+");
        plus.setAttribute("aria-label", "Тренировать: " + label(key));
        plus.addEventListener("click", () => { spend(() => train(key)); $("stats").querySelector(`[data-stat="${CSS.escape(key)}"] button`)?.focus(); });
        row.append(plus);
      }
      return row;
    }));
  }

  function drawShop() {
    if (!has.shop) return $("goods").replaceChildren(make("div", "closed", "Закрыто"));
    $("goods").replaceChildren(...shop.map((item) => {
      const mine = hero.bag?.includes(item.name), row = make("div", mine ? "item mine" : "item"), title = make("span", "", item.name);
      title.append(make("small", "", label(item.stat) + " +" + item.bonus));
      const buyer = make(has.buy && !mine ? "button" : "em", "", mine ? "Ваш" : item.price);
      if (has.buy && !mine) {
        buyer.setAttribute("aria-label", `Купить: ${item.name}, ${item.price} монет`);
        buyer.addEventListener("click", () => spend(() => buy(item)));
      }
      row.append(picture(item.name), title, buyer);
      return row;
    }), ...(shop.length < 3 ? [make("div", "place", "Место для вашего товара")] : []));
  }

  function render() {
    scene.classList.toggle("no-hero", !has.hero);
    scene.classList.toggle("has-foe", has.power);
    if (has.hero) {
      $("name").textContent = hero.name;
      $("level").textContent = "Уровень " + hero.level;
      $("coins").querySelector("b").textContent = hero.coins;
      scene.querySelectorAll("[data-wear]").forEach((g) => g.classList.toggle("on", Boolean(hero.bag?.includes(g.dataset.wear))));
    }
    $("coins").hidden = !has.hero;
    drawStats();
    drawShop();
    $("battle").hidden = !has.power;
    if (has.power) {
      $("power").textContent = getPower();
      $("foe").textContent = foe;
    }
  }

  // Бой: победа даёт уровень и 200 монет, и прилетает дракон сильнее. Проигрыш даёт 50 монет на тренировку
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  $("fight").addEventListener("click", async () => {
    const win = getPower() > foe;
    $("fight").disabled = true;
    $("news").textContent = "";
    scene.classList.add("attack");
    await sleep(350);
    scene.classList.remove("attack");
    scene.classList.add(win ? "win" : "lose");
    hero.coins += win ? 200 : 50;
    if (win) hero.level += 1;
    $("news").textContent = win ? "Победа! Новый уровень и 200 монет" : "Дракон сильнее. Вы нашли 50 монет: тренируйтесь";
    render();
    await sleep(win ? 1900 : 900);
    scene.classList.remove("win", "lose");
    if (win) foe += 40;
    render();
    $("fight").disabled = false;
  });

  $("confetti").innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) / 12}s;background:${["#ffc64a", "#27a0a3", "#e4484f", "#fff4de"][i % 4]}"></i>`).join("");
  render();
}
