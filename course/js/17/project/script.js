// Ваша часть. Зорп и его ответы уже готовы: они в файле bot.js

// ▸ 1
const field = document.querySelector("#text");
const warning = document.querySelector("#error");
addMessage("bot", "Приём! Я Зорп, лечу мимо Земли. Как дела?");
// ◂

// ▸ 2
const form = document.querySelector("#chat");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = field.value.trim();
  if (text === "") {
    warning.textContent = "Напишите хоть слово";
    return;
  }
  addMessage("me", text);
  askZorp(text);
  form.reset();
});
// ◂

// ▸ 3
field.addEventListener("input", () => {
  warning.textContent = "";
  listen(field.value.length);
});
// ◂

// ▸ 4
const settings = document.querySelector("#setup");
settings.addEventListener("submit", (event) => {
  event.preventDefault();
  const mood = document.querySelector("[name=mood]:checked");
  const disco = document.querySelector("#disco");
  setMood(mood.value);
  setDisco(disco.checked);
});
// ◂
