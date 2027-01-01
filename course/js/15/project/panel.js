// Готовая часть: кнопки конструктора. Они вызывают ваши функции из script.js и отдают им нажатую кнопку.
document.querySelectorAll(".papers button").forEach((button) => {
  button.disabled = typeof paint !== "function"; // кнопка включится, когда функция написана
  button.addEventListener("click", () => paint(button));
});

document.querySelectorAll(".things button").forEach((button) => {
  button.disabled = typeof dress !== "function";
  button.addEventListener("click", () => {
    dress(button);
    button.setAttribute("aria-pressed", document.querySelector("#poster").classList.contains(button.dataset.thing));
  });
});
