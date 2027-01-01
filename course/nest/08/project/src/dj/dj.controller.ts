import { Controller, Get, Header } from "@nestjs/common";

// пульт диджея: http://localhost:3000. Страница спрашивает тот же сервер: /tracks и /guests
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Плейлист вечеринки</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; padding: 24px 16px 40px; font: 17px/1.45 system-ui, sans-serif; color: #fff4dc; background: #12302b; }
  main { max-width: 920px; margin: 0 auto; display: grid; gap: 28px; }
  h1 { margin: 0 0 18px; font-size: clamp(30px, 8vw, 46px); line-height: 1.05; letter-spacing: -0.02em; }
  h2 { margin: 0 0 10px; font-size: 20px; }
  .vinyl { width: min(74vw, 300px); aspect-ratio: 1; margin: 0 auto 14px; display: grid; place-items: center; border-radius: 50%; background: repeating-radial-gradient(#101010 0 3px, #262626 4px 6px); box-shadow: 0 14px 40px #0008; animation: spin 6s linear infinite; }
  .vinyl span { width: 42%; aspect-ratio: 1; display: grid; place-items: center; font-size: 56px; border-radius: 50%; background: #ff7a50; }
  @keyframes spin { to { rotate: 360deg; } }
  @media (prefers-reduced-motion: reduce) { .vinyl { animation: none; } }
  #now { margin: 0; min-height: 50px; text-align: center; overflow-wrap: anywhere; }
  #now b { display: block; font-size: 20px; }
  form { display: grid; gap: 12px; padding: 18px; color: #1c1a17; background: #fff4dc; border-radius: 18px; }
  label { display: grid; gap: 4px; font-size: 15px; font-weight: 600; }
  input, select { width: 100%; padding: 12px; font: inherit; font-size: 17px; font-weight: 400; color: inherit; background: #fff; border: 2px solid #b9a982; border-radius: 10px; }
  fieldset { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; max-width: 330px; margin: 0; padding: 0; border: 0; }
  legend { padding: 0 0 4px; font-size: 15px; font-weight: 600; }
  fieldset label { position: relative; height: 46px; display: grid; place-items: center; font-size: 25px; background: #fff; border: 2px solid #b9a982; border-radius: 10px; cursor: pointer; }
  fieldset input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  fieldset label:has(:checked) { background: #ffd23f; border-color: #1c1a17; }
  button { padding: 14px; font: inherit; font-weight: 700; color: #1c1a17; background: #ff7a50; border: 0; border-radius: 10px; cursor: pointer; }
  button:hover { background: #ff9370; }
  :focus-visible, fieldset label:has(:focus-visible) { outline: 3px solid #1b6fd1; outline-offset: 2px; }
  #say { margin: 0; min-height: 25px; font-weight: 600; }
  #say.no { color: #a3230a; }
  ol, ul { margin: 0; padding: 0; list-style: none; }
  ol li { display: grid; grid-template-columns: 52px 1fr; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid #ffffff2b; }
  ol i { height: 52px; display: grid; place-items: center; font-size: 28px; font-style: normal; background: #1f4a42; border-radius: 10px; }
  ol b { display: block; overflow-wrap: anywhere; }
  ul { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 26px; }
  ul li { padding: 6px 12px; background: #1f4a42; border-radius: 99px; }
  ul li.top { color: #1c1a17; background: #ffd23f; font-weight: 700; }
  @media (min-width: 760px) { body { padding-top: 40px; } main { grid-template-columns: 340px 1fr; gap: 56px; } }
</style>
<main>
  <section>
    <div class="vinyl"><span id="cover">🎧</span></div>
    <p id="now"></p>
  </section>
  <section>
    <h1>Плейлист вечеринки</h1>
    <form>
      <label>Песня <input name="title" required maxlength="60" autocomplete="off"></label>
      <label>Кто заказывает <select name="guestId"></select></label>
      <fieldset><legend>Обложка</legend></fieldset>
      <button>Заказать песню</button>
      <p id="say" role="status">Одну песню заказывают один раз</p>
    </form>
  </section>
  <section>
    <h2>Гости</h2>
    <ul id="guests"></ul>
  </section>
  <section>
    <h2>Очередь</h2>
    <ol id="tracks"></ol>
  </section>
</main>
<script>
  const COVERS = ["🎸", "🌊", "🔥", "🚌", "🌙", "🍉"];
  const $ = (selector) => document.querySelector(selector), form = $("form");
  const el = (tag, text, ...inside) => { const node = document.createElement(tag); node.append(text, ...inside); return node; };
  const load = async (url) => (await fetch(url)).json();

  COVERS.forEach((cover, i) => {
    const input = el("input", "");
    Object.assign(input, { type: "radio", name: "cover", value: cover, checked: i === 0 });
    $("fieldset").append(el("label", cover, input));
  });

  async function draw() {
    const [tracks, guests] = await Promise.all([load("/tracks"), load("/guests")]);
    const last = tracks.at(-1), most = Math.max(1, ...guests.map((g) => g._count.tracks)), chosen = form.guestId.value;
    $("#cover").textContent = last ? last.cover : "🎧";
    $("#now").replaceChildren(...(last ? [el("b", last.title), "заказ: " + last.guest.name] : ["Пока тихо. Закажите первую песню."]));
    $("#tracks").replaceChildren(...(tracks.length ? tracks.map((t) => el("li", el("i", t.cover), el("div", el("b", t.title), t.guest.name))) : [el("p", "Здесь появятся заказы гостей.")]));
    $("#guests").replaceChildren(...guests.map((g) => {
      const item = el("li", g.name + ": " + g._count.tracks);
      item.classList.toggle("top", g._count.tracks === most);
      return item;
    }));
    form.guestId.replaceChildren(...guests.map((g) => new Option(g.name, g.id)));
    if (chosen) form.guestId.value = chosen;
  }

  form.onsubmit = async (event) => {
    event.preventDefault();
    const order = { title: form.title.value.trim(), cover: form.cover.value, guestId: Number(form.guestId.value) };
    if (!order.title) return;
    const res = await fetch("/tracks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order) });
    const answer = await res.json();
    $("#say").textContent = res.ok ? "Песня в плейлисте" : answer.message;
    $("#say").className = res.ok ? "" : "no";
    if (res.ok) { form.querySelector("input").value = ""; draw(); }
  };
  draw();
</script>
</html>`;

@Controller()
export class DjController {
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  page() {
    return PAGE;
  }
}
