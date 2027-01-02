// Готово: кнопка «Я иду» включает прожекторы и меняет надпись.
const button = document.querySelector("button");
const lights = document.querySelector("#lights");

if (button) {
  button.addEventListener("click", () => {
    const going = button.textContent === "Я иду";
    button.textContent = going ? "Вы в списке гостей" : "Я иду";
    lights.setAttribute("opacity", going ? ".7" : ".28");
    lights.classList.toggle("motion-safe:animate-pulse", going);
  });
}
