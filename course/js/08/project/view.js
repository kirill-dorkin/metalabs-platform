// Готовая часть: рисует улицу и показывает то, что посчитала ваша программа из script.js
{
  const $ = (id) => document.getElementById("v-" + id);
  const field = { typed, craft };

  // Что получилось в переменных. Переменной ещё нет: undefined
  function report() {
    const read = (get) => { try { return get(); } catch { return undefined; } };
    return { brand: read(() => brand), first: read(() => first), last: read(() => last), left: read(() => left), right: read(() => right), sign: read(() => sign), address: read(() => address), news: read(() => news), sale: read(() => sale) };
  }

  let shown;
  function show(now) {
    const name = now.brand || "", mono = (now.first || "") + (now.last || "");
    document.body.dataset.craft = field.craft;
    $("left").textContent = now.left ?? name;
    $("right").textContent = now.right ?? "";
    $("sign").style.setProperty("--n", Math.max(name.length, 4));
    $("sign").classList.toggle("off", !name);
    $("mono").textContent = $("cup").textContent = mono;
    $("emblem").classList.toggle("on", Boolean(mono));
    const icon = document.getElementById("i-" + now.sign) ? "#i-" + now.sign : "";
    document.querySelectorAll("use").forEach((use) => use.setAttribute("href", icon));
    for (const id of ["news", "sale", "address"]) { $(id).textContent = now[id] || ""; $(id).hidden = !now[id]; }
    $("address").style.setProperty("--n", (now.address || "").length || 1);
    // имя поменялось: вывеска мигает и загорается
    if (shown !== undefined && shown !== name) { $("sign").classList.remove("lit"); void $("sign").offsetWidth; $("sign").classList.add("lit"); }
    shown = name;
  }

  // В поле новое имя: запускаем script.js заново, с новыми значениями, в чистой невидимой странице
  let frame;
  function run() {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.hidden = true;
    const data = Object.entries(field).map(([name, value]) => "let " + name + " = " + JSON.stringify(value).replace(/</g, "\\u003c") + ";").join("");
    frame.srcdoc = "<script>" + data + "<\/script><script src='" + document.getElementById("brain").src.replace(/'/g, "%27") + "'><\/script><script>parent.postMessage((" + report + ")(), '*')<\/script>";
    document.body.append(frame);
  }
  addEventListener("message", (event) => { if (frame && event.source === frame.contentWindow) show(event.data); });

  $("typed").addEventListener("input", (event) => { field.typed = event.target.value; run(); });
  document.querySelectorAll("[data-open]").forEach((button) => button.addEventListener("click", () => {
    field.craft = button.dataset.open;
    document.querySelectorAll("[data-open]").forEach((b) => b.setAttribute("aria-pressed", b === button));
    run();
  }));

  show(report());
}
