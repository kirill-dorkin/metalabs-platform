// Готовая часть: рисует котов и вызывает ваши функции из script.js
{
  const $ = (id) => document.getElementById(id);
  // Функции ещё нет: undefined
  const read = (get) => { try { const it = get(); return typeof it === "function" ? it : undefined; } catch { return undefined; } };
  const my = {
    search: read(() => search), place: read(() => place), hasSleeping: read(() => hasSleeping), allClean: read(() => allClean),
    invite: read(() => invite), disguise: read(() => disguise), wake: read(() => wake),
  };
  const coats = {
    "рыжий": { fur: "#f2954b", dark: "#c9662a", light: "#ffe3c2" },
    "серый": { fur: "#a9b4c2", dark: "#74808f", light: "#eef2f6" },
    "чёрный": { fur: "#3d3949", dark: "#24212d", light: "#6c6680" },
    "белый": { fur: "#fffaf2", dark: "#dccfbd", light: "#ffffff" },
  };
  let row = cats, color = "серый";

  function stripes(c, x, y) {
    return `<path d="M${x - 8} ${y}l2 8M${x} ${y - 2}v9M${x + 8} ${y}l-2 8" stroke="${c.dark}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  function sitting(cat, c) {
    const cream = cat.clean ? "" : `<g fill="#fff"><circle cx="35" cy="53" r="8"/><circle cx="65" cy="53" r="8"/><circle cx="50" cy="61" r="9"/><circle cx="42" cy="58" r="7"/><circle cx="58" cy="58" r="7"/><circle cx="39" cy="99" r="7"/></g><circle cx="65" cy="51" r="3.4" fill="#d9485f"/><circle cx="43" cy="61" r="2.8" fill="#d9485f"/><circle cx="53" cy="65" r="2" fill="#d9485f"/>`;
    const hat = cat.hat ? `<path d="M31 18h38V-8c-12-4-26-4-38 0z" fill="#25222e"/><path d="M31 9h38v9H31z" fill="#d9485f"/><ellipse cx="50" cy="19" rx="31" ry="5.5" fill="#25222e"/><circle cx="62" cy="38" r="9" fill="none" stroke="#f2c14e" stroke-width="2.5"/><path d="M69 44c5 8 4 16 1 24" fill="none" stroke="#f2c14e" stroke-width="1.5"/>` : "";
    return `<path d="M70 98c22 2 26-18 16-32" fill="none" stroke="${c.dark}" stroke-width="10" stroke-linecap="round"/>
      <path d="M24 106c-4-36 8-50 26-50s30 14 26 50z" fill="${c.fur}"/><ellipse cx="50" cy="84" rx="12" ry="17" fill="${c.light}"/>
      <ellipse cx="38" cy="104" rx="11" ry="6" fill="${c.light}"/><ellipse cx="62" cy="104" rx="11" ry="6" fill="${c.light}"/>
      <path d="M24 34L25 7l20 13zM76 34L75 7 55 20z" fill="${c.fur}"/><path d="M29 26l1-11 9 7zM71 26l-1-11-9 7z" fill="#e98f93"/>
      <ellipse cx="50" cy="40" rx="28" ry="23" fill="${c.fur}"/>${stripes(c, 50, 20)}
      <ellipse cx="50" cy="51" rx="13" ry="9" fill="${c.light}"/>
      <g class="eyes"><ellipse cx="38" cy="38" rx="6" ry="6.5" fill="#f6e27a"/><ellipse cx="62" cy="38" rx="6" ry="6.5" fill="#f6e27a"/><ellipse cx="38" cy="38" rx="2.6" ry="5.4" fill="#1b1a22"/><ellipse cx="62" cy="38" rx="2.6" ry="5.4" fill="#1b1a22"/></g>
      <path d="M20 46l14 3M20 54l14-1M80 46l-14 3M80 54l-14-1" stroke="${c.light}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M50 52c-1 5-7 5-8 2M50 52c1 5 7 5 8 2" fill="none" stroke="#3b2a2a" stroke-width="1.6" stroke-linecap="round"/>${cream}
      <path d="M46 46h8l-4 5z" fill="#dd6c78"/>${hat}`;
  }
  function curled(c) {
    return `<g class="breath"><path d="M14 88c0-24 20-34 42-34s34 16 34 34-16 21-40 21-36-4-36-21z" fill="${c.fur}"/>
      <path d="M52 58l-3 9M63 58l-1 10M74 63l-4 9" stroke="${c.dark}" stroke-width="3.5" stroke-linecap="round"/></g>
      <g stroke="${c.dark}" stroke-width="2.2" stroke-linejoin="round"><ellipse cx="33" cy="80" rx="24" ry="18" fill="${c.fur}"/><path d="M13 74l-1-27 19 15zM53 74l1-27-19 15z" fill="${c.fur}"/></g>
      <ellipse cx="33" cy="80" rx="23" ry="17" fill="${c.fur}"/><path d="M16 64l0-9 9 7zM50 64l0-9-9 7z" fill="#e98f93"/>
      <path d="M18 79c2 4 8 4 10 0M36 79c2 4 8 4 10 0" fill="none" stroke="${c.light}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M84 92c-8 16-44 16-62 6" fill="none" stroke="${c.dark}" stroke-width="13" stroke-linecap="round"/>
      <g class="zzz" fill="#fff8e6" font-family="Arial, sans-serif" font-weight="700"><text x="58" y="42" font-size="17">z</text><text x="71" y="28" font-size="22">z</text></g>`;
  }
  function picture(cat, box = "0 0 100 110") {
    const c = coats[cat.color] || coats["серый"];
    return `<svg viewBox="${box}" aria-hidden="true">${cat.sleeps ? curled(c) : sitting(cat, c)}</svg>`;
  }
  const say = (value) => value === undefined ? "" : String(value);

  function show() {
    const found = my.search && my.search(row, color);
    document.querySelectorAll("#clues button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.color === color));
    document.body.classList.toggle("searching", Boolean(found));

    $("row").innerHTML = row.map((cat) => `<button class="cat${cat === found ? " lit" : ""}${cat.clean || cat.sleeps ? "" : " thief"}" data-id="${cat.id}" ${cat.sleeps && my.wake ? "" : "disabled"} aria-label="${cat.name}${cat.sleeps ? ", спит" : ""}">${picture(cat)}<span>${cat.name}</span></button>`).join("")
      + (row.length > 5 ? "" : `<button class="cat empty" id="call" aria-label="Позвать соседа" ${my.invite ? "" : "disabled"}><i></i><span>${my.invite ? "Позвать" : "Сосед"}</span></button>`);

    $("found").textContent = my.search ? (found ? found.name : "undefined") : "";
    $("place").textContent = say(my.place && my.place(row, color));
    $("sleeping").textContent = say(my.hasSleeping && my.hasSleeping(row));
    $("clean").textContent = say(my.allClean && my.allClean(row));

    const copy = found && my.disguise && my.disguise(found);
    $("poster").innerHTML = copy ? picture({ ...copy, sleeps: false }, "0 -14 100 124") : "<em>?</em>";
    $("alias").textContent = copy ? copy.name : "";
  }

  $("clues").addEventListener("click", (event) => {
    if (!event.target.dataset.color) return;
    color = event.target.dataset.color;
    show();
  });
  $("row").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "call") {
      row = my.invite(row, guest);
      $("news").textContent = `Пришёл ${guest.name}. В новом ряду котов ${row.length}, а в cats по-прежнему ${cats.length}.`;
    } else {
      const id = Number(button.dataset.id);
      row = my.wake(row, id);
      const cat = row.find((one) => one.id === id);
      $("news").textContent = cat.clean ? `${cat.name} проснулся. Усы чистые, это не он.` : `Попался! Усы в креме: торт съел ${cat.name}.`;
      $("news").classList.toggle("caught", !cat.clean);
    }
    show();
  });
  show();
}
