// Страница с магическим шаром. Она спрашивает ваш сервер и показывает его ответы
export const page = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Магический шар</title>
<style>
  * { box-sizing: border-box; }
  html { background: #150b2e; }
  body { margin: 0; min-height: 100vh; display: grid; grid-template-columns: minmax(0, 400px); place-content: center; padding: 24px 16px; font: 17px/1.45 system-ui, sans-serif; color: #f3ecff; background: radial-gradient(circle at 50% 25%, #4b2a86, #150b2e 70%); }
  main { text-align: center; }
  h1 { margin: 0 0 18px; font-size: 28px; }
  .ball { width: 270px; height: 270px; margin: 0 auto; padding: 44px; display: grid; place-items: center; border-radius: 50%; font-size: 20px; font-weight: 600; text-wrap: balance; overflow-wrap: anywhere; color: #fff; background: radial-gradient(circle at 32% 24%, #c9a8ff 0, #7a45d6 26%, #3b1a80 62%, #220d52); box-shadow: 0 0 80px #9b6bff88, inset 0 -18px 40px #12063a; }
  .stand { width: 170px; height: 34px; margin: -12px auto 26px; border-radius: 12px 12px 22px 22px; background: linear-gradient(#e6b34d, #9a6a1c); }
  form { display: flex; gap: 8px; margin-top: 10px; }
  input { flex: 1; min-width: 0; padding: 12px; font: inherit; color: #1e1038; background: #f6f0ff; border: 0; border-radius: 10px; }
  input::placeholder { color: #6d5f88; }
  button { width: 116px; padding: 12px 6px; font: inherit; font-weight: 700; color: #2b1a00; background: #ffc857; border: 0; border-radius: 10px; cursor: pointer; }
  input:focus-visible, button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
  @media (prefers-reduced-motion: no-preference) { .think { animation: think .5s ease-out; } @keyframes think { 50% { transform: rotate(-3deg) scale(1.03); } } }
</style>
<main>
  <h1>Магический шар</h1>
  <div class="ball" aria-live="polite"></div>
  <div class="stand"></div>
  <form id="fortune"><input name="name" aria-label="Ваше имя" placeholder="Ваше имя" required autocomplete="off"><button>Узнать</button></form>
  <form id="friends"><input name="a" aria-label="Первый друг" placeholder="Имя" required autocomplete="off"><input name="b" aria-label="Второй друг" placeholder="Друг" required autocomplete="off"><button>Дружба</button></form>
  <form id="book"><input name="text" aria-label="Своё предсказание" placeholder="Своё предсказание" autocomplete="off"><button>Добавить</button></form>
</main>
<script>
  const ball = document.querySelector(".ball");
  const say = (text) => {
    ball.textContent = text;
    ball.classList.remove("think");
    void ball.offsetWidth;
    ball.classList.add("think");
  };
  const ask = async (url, options) => {
    const answer = await (await fetch(url, options)).json();
    say(answer.error ?? answer.text ?? (answer.percent ? answer.a + " и " + answer.b + ": " + answer.percent + "%" : "Шар запомнил: " + answer.added));
  };
  for (const form of document.forms) form.onsubmit = (event) => {
    event.preventDefault();
    const data = new FormData(form);
    if (form.id === "book") ask("/book", { method: "POST", body: JSON.stringify({ text: data.get("text").trim() }) });
    else ask("/" + form.id + "?" + new URLSearchParams(data));
    form.reset();
  };
  fetch("/hello").then(async (res) => say(res.ok ? await res.text() : "Шар ещё спит"));
</script>
</html>`;
