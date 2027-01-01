// Ваша часть. Плакат и кнопки уже готовы: они в index.html, style.css и panel.js

// ▸ 1
const hero = document.querySelector("#hero");
hero.textContent = "Кот Барсик";
// ◂

// ▸ 2
const story = document.querySelector("#story");
story.innerHTML = "Украл <b>три самсы</b> и уехал на скейте";
// ◂

// ▸ 3
const poster = document.querySelector("#poster");
poster.classList.remove("secret");
poster.classList.add("stamped");
// ◂

// ▸ 4
hero.style.color = "darkred";
hero.style.fontSize = "50px";
// ◂

// ▸ 5
function paint(button) {
  poster.style.backgroundColor = button.dataset.paper;
}
// ◂

// ▸ 6
function dress(button) {
  poster.classList.toggle(button.dataset.thing);
}
// ◂
