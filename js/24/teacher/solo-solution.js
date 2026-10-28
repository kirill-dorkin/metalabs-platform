// JavaScript #24 · Самостоятельно · Тема и счётчик — решение
let theme = localStorage.getItem("theme") || "light";
document.body.classList.toggle("dark", theme === "dark");
console.log(theme);

let count = Number(localStorage.getItem("count")) || 0;
const countEl = document.querySelector("#count");
function render() {
  countEl.textContent = count;
}
render();
console.log(count);

document.querySelector("#theme").addEventListener("click", () => {
  theme = theme === "light" ? "dark" : "light";
  document.body.classList.toggle("dark", theme === "dark");
  localStorage.setItem("theme", theme);
  console.log("Тема: " + theme);
});

function change(delta) {
  count = count + delta;
  localStorage.setItem("count", count);
  render();
  console.log(count);
}
document.querySelector("#plus").addEventListener("click", () => change(1));
document.querySelector("#minus").addEventListener("click", () => change(-1));

document.querySelector("#reset").addEventListener("click", () => {
  localStorage.removeItem("count");
  count = 0;
  render();
  console.log("Сброшено");
});
