// JavaScript #17 · Самостоятельно · Обратная связь — решение
const form = document.querySelector("#feedback");
const emailInput = document.querySelector("#email");
const ratingSelect = document.querySelector("#rating");
const messageInput = document.querySelector("#message");
const error = document.querySelector("#error");
const counter = document.querySelector("#counter");
const status = document.querySelector("#status");
console.log(form.id);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Проверяем отзыв");

  const email = emailInput.value.trim();
  const rating = ratingSelect.value;
  const message = messageInput.value.trim();

  if (!email.includes("@")) {
    error.textContent = "Неверный email";
    console.log("Ошибка: email");
    return;
  }
  if (message.length < 10) {
    error.textContent = "Слишком коротко";
    console.log("Ошибка: слишком коротко");
    return;
  }

  console.log(email + " | " + rating + " | " + message.length);
  status.textContent = Number(rating) <= 2 ? "Нам жаль. Мы свяжемся с вами" : "Спасибо!";
  error.textContent = "";
  form.reset();
  counter.textContent = "0/200"; // при сбросе событие input не срабатывает
});

messageInput.addEventListener("input", () => {
  counter.textContent = messageInput.value.length + "/200";
});
