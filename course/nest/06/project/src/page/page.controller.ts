import { Controller, Get, Header } from "@nestjs/common";

// страница со стеной: http://localhost:3000. Она отправляет файлы на тот же сервер и показывает его ответ
const PAGE = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Стена гифок</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; padding: 28px 16px 48px; font: 17px/1.5 system-ui, sans-serif; color: #2b1a3d; background: #ffe3b3 radial-gradient(#f4c77b 2px, transparent 2.5px) 0 0 / 26px 26px; }
  main { max-width: 860px; margin: 0 auto; }
  h1 { margin: 0; font-size: clamp(32px, 8vw, 52px); line-height: 1.1; }
  .panel { margin: 20px 0; padding: 18px; background: #fff; border: 3px solid #2b1a3d; border-radius: 18px; box-shadow: 6px 6px 0 #2b1a3d; }
  h2 { margin: 0 0 10px; font-size: 19px; }
  form, #friends { display: flex; flex-wrap: wrap; gap: 10px; }
  #friends { margin-top: 6px; }
  form + h2 { margin-top: 20px; }
  input { flex: 1 1 200px; min-width: 0; min-height: 46px; padding: 9px 12px; font: inherit; color: inherit; background: #fff8ea; border: 2px solid #2b1a3d; border-radius: 12px; }
  button { min-height: 46px; padding: 8px 16px; font: inherit; font-weight: 700; color: #2b1a3d; background: #ffd23f; border: 2px solid #2b1a3d; border-radius: 12px; cursor: pointer; }
  form button { color: #fff; background: #c2255c; }
  input:focus-visible, button:focus-visible { outline: 3px solid #4361ee; outline-offset: 2px; }
  #answer { min-height: 52px; margin: 16px 0 0; padding: 12px 14px; overflow-wrap: anywhere; background: #f3ecfa; border-radius: 12px; }
  #answer.ok { background: #d8f5df; }
  #answer.bad { background: #ffdede; }
  #wall { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 20px; margin: 28px 0 0; padding: 0; list-style: none; }
  #wall li { padding: 10px 10px 8px; text-align: center; font-weight: 700; background: #fff; border-radius: 6px; box-shadow: 0 6px 16px #2b1a3d33; transform: rotate(-2deg); overflow-wrap: anywhere; }
  #wall li:nth-child(even) { transform: rotate(2deg); }
  #wall img, #wall span { display: grid; place-items: center; width: 100%; aspect-ratio: 1; margin-bottom: 8px; object-fit: cover; background: #f3ecfa; border-radius: 4px; }
  #wall .pixel { image-rendering: pixelated; }
  #wall span { padding: 8px; font-weight: 400; }
</style>
</head>
<body>
<main>
  <h1>Стена гифок</h1>
  <section class="panel">
    <h2>Ваша гифка</h2>
    <form>
      <input name="from" aria-label="Ваше имя" placeholder="Ваше имя" maxlength="30" required>
      <input name="gif" type="file" aria-label="Файл с гифкой" required>
      <button>На стену</button>
    </form>
    <h2>Или пусть пришлёт друг</h2>
    <div id="friends">
      <button value="begimai">Бегимай: рыжий кот</button>
      <button value="nurlan">Нурлан: чёрный кот</button>
      <button value="aibek">Айбек: фото</button>
      <button value="joker">Шутник: текст</button>
      <button value="timur">Тимур: рыба</button>
    </div>
    <p id="answer" aria-live="polite">Здесь будет ответ сервера.</p>
  </section>
  <ul id="wall"></ul>
</main>
<script src="/page.js"></script>
</body>
</html>`;

const SCRIPT = `
const wall = document.querySelector("#wall"), box = document.querySelector("#answer");

// файла нет или это не картинка: вместо гифки подпись
function empty(text) {
  const span = document.createElement("span");
  span.textContent = text;
  return span;
}

async function draw() {
  const posts = await (await fetch("/gifs")).json();
  wall.replaceChildren(...posts.reverse().map((post) => {
    const li = document.createElement("li");
    if (post.url) {
      const img = document.createElement("img");
      img.alt = "Гифка: " + post.from;
      img.onerror = () => img.replaceWith(empty("файл не открылся"));
      // маленькую гифку увеличиваем по точкам, чтобы она не размылась
      img.onload = () => img.classList.toggle("pixel", img.naturalWidth < 64);
      img.src = post.url;
      li.append(img);
    } else li.append(empty("файл не сохранён"));
    li.append(post.from);
    return li;
  }));
}

async function send(url, body) {
  const res = await fetch(url, { method: "POST", body });
  const answer = await res.json();
  box.className = res.ok ? "ok" : "bad";
  box.textContent = res.status + ": " + (res.ok ? "гифка на стене" : answer.message);
  draw();
}

document.forms[0].onsubmit = (event) => {
  event.preventDefault();
  send("/gifs", new FormData(event.target));
};
document.querySelector("#friends").onclick = (event) => {
  if (event.target.value) send("/friends/" + event.target.value);
};
draw();
`;

@Controller()
export class PageController {
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  page() {
    return PAGE;
  }

  @Get("page.js")
  @Header("Content-Type", "text/javascript; charset=utf-8")
  script() {
    return SCRIPT;
  }
}
