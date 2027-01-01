// Страница хит-парада: http://localhost:3000. Она спрашивает ваш сервер и показывает его ответы
export const page = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Хит-парад вечеринки</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; padding: 26px 16px 40px; font: 17px/1.4 system-ui, sans-serif; color: #1c0d08; background: #ff6a3d; }
  main { max-width: 440px; margin: 0 auto; display: grid; gap: 24px; }
  h1 { margin: 0; font-size: clamp(44px, 13vw, 58px); font-weight: 900; line-height: .95; letter-spacing: -.04em; }
  #top { display: grid; justify-items: center; gap: 18px; text-align: center; }
  .disc { width: min(290px, 78vw); aspect-ratio: 1; display: grid; place-items: center; border-radius: 50%; background: conic-gradient(#fff0 0 8%, #fff3 12%, #fff0 17% 58%, #fff3 62%, #fff0 67%), repeating-radial-gradient(#1c0d08 0 3px, #37211a 4px 5px); box-shadow: 0 18px 40px #7a210088; }
  .disc b { width: 41%; aspect-ratio: 1; display: grid; place-items: center; font-size: 54px; line-height: 1; background: #ffd84a; border-radius: 50%; }
  #top h2 { margin: 0; font-size: 29px; font-weight: 900; line-height: 1.1; letter-spacing: -.02em; overflow-wrap: anywhere; text-wrap: balance; }
  #top p { margin: 6px 0 0; }
  ol { margin: 0; padding: 0; list-style: none; background: #fff6ec; border-radius: 18px; overflow: hidden; }
  li { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 13px 14px; }
  li + li { border-top: 2px solid #ffd9c4; }
  li > b { font-size: 28px; font-weight: 900; text-align: center; }
  li span { overflow-wrap: anywhere; font-weight: 700; }
  li small { display: block; font-size: 15px; font-weight: 400; color: #6b4030; }
  button { min-height: 46px; padding: 0 16px; font: inherit; font-weight: 700; color: #fff; background: #1c0d08; border: 0; border-radius: 12px; cursor: pointer; }
  button:hover { background: #47271b; }
  li button { min-width: 64px; color: #1c0d08; background: #ffd84a; font-variant-numeric: tabular-nums; }
  li button:hover { background: #ffc61a; }
  form { display: grid; gap: 12px; }
  label { display: grid; gap: 5px; font-weight: 700; }
  input { width: 100%; min-height: 48px; padding: 0 14px; font: inherit; font-weight: 400; color: inherit; background: #fff6ec; border: 2px solid #1c0d08; border-radius: 12px; }
  :focus-visible { outline: 3px solid #1c0d08; outline-offset: 3px; }
  #say { position: sticky; bottom: 12px; margin: 0; padding: 12px 16px; font-weight: 700; color: #1c0d08; background: #ffd84a; border: 2px solid #1c0d08; border-radius: 12px; }
  @media (prefers-reduced-motion: no-preference) { .disc { animation: spin 9s linear infinite; } @keyframes spin { to { transform: rotate(1turn); } } }
  @media (min-width: 860px) {
    body { padding: 48px 32px; }
    main { max-width: 980px; grid-template-columns: 1fr 1fr; gap: 32px 64px; align-items: start; }
    h1 { grid-column: 1 / -1; font-size: 84px; }
    #top { grid-row: span 3; }
    .disc { width: 380px; }
    .disc b { font-size: 72px; }
    #top h2 { font-size: 38px; }
  }
</style>
<main>
  <h1>Хит-парад вечеринки</h1>
  <section id="top" aria-label="Первое место"></section>
  <ol aria-label="Все песни"></ol>
  <form>
    <label>Ваше имя <input name="guest" required maxlength="20" autocomplete="off"></label>
    <label>Ваша песня <input name="song" required maxlength="40" autocomplete="off"></label>
    <button>Добавить в хит-парад</button>
  </form>
  <p id="say" role="status">Голосуйте жёлтой кнопкой: один гость, один голос.</p>
</main>
<script>
  const $ = (selector) => document.querySelector(selector), form = $("form");
  const el = (tag, ...inside) => { const node = document.createElement(tag); node.append(...inside); return node; };
  const say = (text) => { $("#say").textContent = text; };
  let last = "";

  // смайлик в начале названия едет на пластинку, остальное остаётся названием
  const split = (song) => { const first = song.split(" ")[0]; return /^\\p{Extended_Pictographic}/u.test(first) && first !== song ? [first, song.slice(first.length + 1)] : ["🎵", song]; };

  async function send(url, data) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const answer = await res.json();
    await draw();
    return res.ok ? null : answer.error;
  }

  async function vote(song) {
    const guest = form.guest.value.trim();
    if (!guest) { say("Сначала впишите своё имя."); return form.guest.focus(); }
    say(await send("/songs/" + song.id + "/votes", { guest }) ?? "Голос принят: " + song.song);
  }

  async function draw() {
    const res = await fetch("/songs");
    if (!res.ok) return say("Хит-парад ещё не собран: сервер ответил " + res.status);
    const songs = await res.json(), now = JSON.stringify(songs);
    if (now === last || !songs.length) return;
    last = now;
    const [icon, title] = split(songs[0].song), disc = el("div", el("b", icon));
    disc.className = "disc";
    $("#top").replaceChildren(disc, el("div", el("h2", title), el("p", "Первое место, поставил гость " + songs[0].guest)));
    $("ol").replaceChildren(...songs.map((song, i) => {
      const button = el("button", "♥ " + song.votes);
      button.ariaLabel = "Голос за песню " + song.song + ", сейчас " + song.votes;
      button.onclick = () => vote(song);
      return el("li", el("b", i + 1), el("span", song.song, el("small", song.guest)), button);
    }));
  }

  form.onsubmit = async (event) => {
    event.preventDefault();
    const song = form.song.value.trim(), error = await send("/songs", { song, guest: form.guest.value.trim() });
    say(error ?? "Ваша песня в хит-параде!");
    if (!error) form.song.value = "";
  };
  draw();
  setInterval(draw, 4000); // друзья тоже голосуют
</script>
</html>`;
