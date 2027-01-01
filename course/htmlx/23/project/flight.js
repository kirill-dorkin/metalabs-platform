// Готово: шар смотрит, что написано в бланке и прошли ли поля свои правила
const sky = document.querySelector(".sky");
const show = (selector, text) => (sky.querySelector(selector).textContent = text);
const field = (name) => document.querySelector(`[name="${name}"]`);
// текст поля, если браузер считает его верным; поля ещё нет или в нём ошибка: пусто
const good = (name) => (field(name)?.checkValidity() ? field(name).value.trim() : "");
let timer;

function draw() {
  const captain = good("captain");
  const pilot = good("pilot");
  const names = [captain, pilot].filter(Boolean).join(" + ");
  show(".names", names);
  sky.querySelector(".names").style.fontSize = Math.min(22, 290 / (names.length || 1)) + "px";
  show(".cloud", good("words"));
  sky.classList.toggle("one", captain !== "");
  sky.classList.toggle("two", pilot !== "");
  sky.classList.toggle("named", names !== "");
  sky.classList.toggle("lit", good("ticket") !== "");
  sky.classList.toggle("worded", good("words") !== "");
}

function land() {
  clearInterval(timer);
  sky.classList.remove("fly");
  show(".meter b", good("height") || "0");
  show(".address b", "/");
}

document.addEventListener("input", () => {
  draw();
  land();
});

// браузер сам проверил поля: с ошибкой сюда не попадаем
document.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const data = decodeURIComponent(new URLSearchParams(new FormData(form)).toString().replaceAll("+", " "));
  const path = form.getAttribute("action") || "/";
  show(".address b", form.method === "post" ? path : path + "?" + data);
  sky.classList.add("fly");
  const top = Number(good("height")) || 100;
  let now = 0;
  clearInterval(timer);
  timer = setInterval(() => {
    now = Math.min(top, now + Math.ceil(top / 60));
    show(".meter b", now);
    if (now === top) clearInterval(timer);
  }, 50);
});

draw();
