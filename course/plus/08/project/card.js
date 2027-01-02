// Готово: кнопка темы ставит класс dark на <html>, кнопка «Взять в команду» выключает сама себя.
const theme = document.querySelector("#theme");
const take = document.querySelector("#take");

theme.addEventListener("click", () => {
  const night = document.documentElement.classList.toggle("dark");
  theme.textContent = night ? "Включить день" : "Включить ночь";
});

if (take) {
  take.addEventListener("click", () => {
    take.disabled = true;
    take.textContent = "Уже в команде";
  });
}
