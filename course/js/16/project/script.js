// ▸ 1
const bean = document.querySelector("#bean");
const scoreEl = document.querySelector("#score");
const resetButton = document.querySelector("#reset");
let score = 0;
// ◂

// ▸ 2
bean.addEventListener("click", () => {
  score++;
  scoreEl.textContent = score;
});
// ◂

// ▸ 3
bean.addEventListener("click", () => {
  bean.style.left = Math.random() * 80 + "%";
  bean.style.top = Math.random() * 70 + "%";
});
// ◂

// ▸ 4
document.querySelector("#night").addEventListener("click", () => {
  document.body.classList.toggle("night");
});
// ◂

// ▸ 5
resetButton.addEventListener("click", () => {
  score = 0;
  scoreEl.textContent = score;
});
// ◂

// ▸ 6
document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") {
    bean.classList.toggle("big");
  }
});
// ◂
