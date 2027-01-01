// JavaScript #16 · Самостоятельно · Лампа — решение
const colors = document.querySelectorAll(".color");
console.log(colors.length);

const lamp = document.querySelector("#lamp");
const switchButton = document.querySelector("#switch");
switchButton.addEventListener("click", () => {
  lamp.classList.toggle("on");
  console.log(lamp.classList.contains("on"));
});

let clicks = 0;
const clicksEl = document.querySelector("#clicks");
switchButton.addEventListener("click", () => {
  clicks++;
  clicksEl.textContent = clicks;
});

colors.forEach((btn) => {
  btn.addEventListener("click", (event) => {
    lamp.style.background = event.target.dataset.color;
    console.log("Цвет: " + event.target.dataset.color);
  });
});

const nameInput = document.querySelector("#name");
const greet = document.querySelector("#greet");
nameInput.addEventListener("input", () => {
  greet.textContent = "Привет, " + nameInput.value + "!";
});
nameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    console.log("Сохранено: " + nameInput.value);
  }
});

lamp.addEventListener("mouseenter", () => lamp.classList.add("glow"));
lamp.addEventListener("mouseleave", () => lamp.classList.remove("glow"));

lamp.addEventListener("dblclick", () => {
  lamp.classList.remove("on");
  console.log("Сброс");
});
