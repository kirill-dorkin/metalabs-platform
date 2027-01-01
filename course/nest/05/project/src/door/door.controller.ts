import { Controller, Get, Header } from "@nestjs/common";

// страница с дверью клуба: http://localhost:3000. Она спрашивает тот же сервер и показывает его ответ
const PAGE = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Закрытый клуб</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; font: 17px/1.5 system-ui, sans-serif; color: #f6ead2; background: radial-gradient(circle at 50% 20%, #3b2a63, #120c24 70%); }
  main { width: 100%; max-width: 380px; padding: 28px 24px; text-align: center; background: #5a3320; border: 6px solid #371d10; border-radius: 190px 190px 14px 14px; box-shadow: 0 0 70px #ffb84d55; }
  .owl { font-size: 76px; line-height: 1.1; }
  h1 { margin: 4px 0 0; font-size: 28px; }
  p { margin: 4px 0 18px; }
  form { display: flex; gap: 8px; margin-top: 10px; }
  input { flex: 1; min-width: 0; padding: 12px; font: inherit; color: #26140a; background: #fff6e3; border: 0; border-radius: 10px; }
  input::placeholder { color: #7a6650; }
  button { min-width: 92px; padding: 12px 8px; font: inherit; font-weight: 700; color: #26140a; background: #ffb84d; border: 0; border-radius: 10px; cursor: pointer; }
  input:focus-visible, button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
  #answer { min-height: 196px; margin-top: 18px; padding: 14px; text-align: left; background: #26140a; border-radius: 10px; }
  #answer div + div { margin-top: 6px; }
  #answer b { color: #ffb84d; }
</style>
<main>
  <div class="owl">🦉</div>
  <h1>Закрытый клуб</h1>
  <p>Сова слушает</p>
  <form data-url="/club?word="><input aria-label="Пароль" placeholder="Пароль" autocomplete="off"><button>Войти</button></form>
  <form data-url="/vip?name="><input aria-label="Имя для VIP" placeholder="Имя для VIP" autocomplete="off"><button>В VIP</button></form>
  <div id="answer" aria-live="polite">Дверь закрыта.</div>
</main>
<script>
  const NAMES = { tonight: "Сегодня", snack: "Угощение", secret: "Секрет", room: "Вы в комнате", guest: "Вы гость номер", owl: "Сова", message: "Сервер" };
  const box = document.querySelector("#answer");
  for (const form of document.forms) form.onsubmit = async (event) => {
    event.preventDefault();
    const res = await fetch(form.dataset.url + encodeURIComponent(form.querySelector("input").value.trim()));
    const answer = await res.json();
    box.replaceChildren(...Object.keys(NAMES).filter((key) => key in answer).map((key) => {
      const row = document.createElement("div"), name = document.createElement("b");
      name.textContent = NAMES[key] + ": ";
      row.append(name, String(answer[key]));
      return row;
    }));
  };
</script>
</html>`;

@Controller()
export class DoorController {
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  door() {
    return PAGE;
  }
}
