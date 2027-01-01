// Готово заранее: эти функции рисуют игру на странице
const SPOTS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

function dieHtml(n) {
  const spots = SPOTS[n].map((place) => `<b class="s${place}"></b>`).join("");
  return `<i class="die new" role="img" aria-label="${n}" data-n="${n}">${spots}</i>`;
}

export function showDice(you, bot) {
  document.querySelector("#you-dice").innerHTML = you.map(dieHtml).join("");
  document.querySelector("#bot-dice").innerHTML = bot.map(dieHtml).join("");
}

export function showPoints(you, bot) {
  document.querySelector("#you-points").textContent = you;
  document.querySelector("#bot-points").textContent = bot;
}

export function showText(text) {
  document.querySelector("#text").textContent = text;
}
