// JavaScript #17 · Самостоятельно · Обратная связь — решение
const form = document.querySelector("#feedback");
const email = document.querySelector("#email");
const rating = document.querySelector("#rating");
const message = document.querySelector("#message");
const error = document.querySelector("#error");
const counter = document.querySelector("#counter");
const status = document.querySelector("#status");
console.log(form.id);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Проверяем отзыв");

  const mail = email.value.trim();
  const text = message.value.trim();

  if (!mail.includes("@")) {
    error.textContent = "Неверный email";
    console.log("Ошибка: email");
    return;
  }
  if (text.length < 10) {
    error.textContent = "Слишком коротко";
    console.log("Ошибка: слишком коротко");
    return;
  }

  console.log(mail + " | " + rating.value + " | " + text.length);
  status.textContent = Number(rating.value) <= 2 ? "Нам жаль. Мы свяжемся с вами" : "Спасибо!";
  error.textContent = "";
  form.reset();
});

message.addEventListener("input", () => {
  counter.textContent = message.value.length + "/200";
});
