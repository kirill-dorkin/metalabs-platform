// Готовая часть: механика табло. В script.js вы находите элементы, а эти функции с ними работают.
const colors = { yellow: "#ffd23f", red: "#ff7b6b", green: "#5df2a0" };

// Зажечь строку табло: light(строка, "yellow")
function light(flight, color) {
  flight.style.setProperty("--on", colors[color] || color);
  flight.classList.remove("lit");
  flight.offsetWidth; // без этого строка не перевернётся второй раз
  flight.classList.add("lit");
}

// Сказать голосом диктора: say("текст")
function say(text) {
  document.querySelector("#voice").textContent = text;
}

// Показать опоздания на счётчике: showDelay(минуты)
function showDelay(minutes) {
  const digits = String(minutes).padStart(3, "0").split("");
  document.querySelector("#delay").innerHTML = digits.map((digit) => "<i>" + digit + "</i>").join("");
  document.querySelector(".delay").classList.add("lit");
}

// Билеты работают, когда в script.js появилась функция findFlight
document.addEventListener("DOMContentLoaded", () => {
  const rows = [...document.querySelectorAll(".flight")];
  const before = rows.map((row) => [row.className, row.style.cssText]);
  const voice = document.querySelector("#voice").textContent;
  document.querySelectorAll(".tickets button").forEach((button) => {
    button.disabled = typeof findFlight !== "function";
    button.addEventListener("click", () => {
      rows.forEach((row, i) => { [row.className, row.style.cssText] = before[i]; });
      say(voice);
      document.querySelector(".tickets .chosen")?.classList.remove("chosen");
      button.classList.add("chosen");
      findFlight(button.dataset.number);
      document.querySelector("#" + button.dataset.number)?.scrollIntoView({ block: "nearest" });
    });
  });
});
