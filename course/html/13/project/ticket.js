// Готово: билет получает данные формы так же, как сервер, парами «имя=значение».
// Поле без name сюда не попадёт.
const form = document.querySelector("form");
const ticket = document.querySelector(".ticket");
const ZONES = {
  dance: { title: "Танцпол", price: 1500 },
  balcony: { title: "Балкон", price: 2500 },
  vip: { title: "VIP у сцены", price: 5000 },
};
const SHIRT = 900;

function draw() {
  const data = Object.fromEntries(new FormData(form));
  const zone = ZONES[data.zone];
  const count = Number(data.count || 1);
  const shown = {
    guest: data.guest,
    mail: data.mail,
    zone: zone ? zone.title : data.zone,
    count: data.count,
    shirt: data.shirt ? "футболка" : "",
  };
  for (const cell of ticket.querySelectorAll("[data-from]")) cell.textContent = shown[cell.dataset.from] || "";
  const total = (zone ? zone.price * count : 0) + (data.shirt ? SHIRT : 0);
  ticket.querySelector(".price").textContent = total.toLocaleString("ru-RU") + " сом";
  ticket.dataset.zone = data.zone || "";
  ticket.classList.toggle("ticket--two", count > 1);
}

function pay(done) {
  ticket.classList.toggle("ticket--paid", done);
  ticket.querySelector(".stamp").textContent = done ? "Куплен" : "";
}

form.addEventListener("input", () => {
  pay(false);
  draw();
});
// браузер сам проверил поля: с ошибкой сюда не попадаем
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (form.querySelector("button")) pay(true);
});
draw();
