// Готово заранее: эти три функции рисуют данные на странице
const list = document.querySelector("#films");
const text = document.querySelector("#text");

function showText(message) {
  list.innerHTML = "";
  text.textContent = message;
}

function showFilms(films) {
  text.textContent = "";
  list.innerHTML = films.map((f) => `<li>
    <div class="poster" style="background: linear-gradient(160deg, ${f.colors[0]}, ${f.colors[1]})">${f.picture}<i>${f.rating}</i></div>
    <h2>${f.title}</h2>
    <p>${f.genre}<br>${f.price} сом</p>
    <p class="time">${f.times.join(" · ")}</p>
  </li>`).join("");
}

function showBest(films) {
  const top = Math.max(...films.map((f) => f.rating));
  const film = films.find((f) => f.rating === top);
  const screen = document.querySelector("#screen");
  screen.classList.add("on");
  screen.innerHTML = `<b>${film.picture}</b><p>Лучший фильм недели <strong>${film.title}</strong> оценка ${film.rating}</p>`;
}

// ▸ 1
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return await res.json();
}
// ◂

// ▸ 2
async function showCinema() {
  const cinema = await getJSON("cinema.json");
  document.querySelector("#name").textContent = cinema.name;
  document.querySelector("#about").textContent = cinema.about;
}
showCinema();
// ◂

// ▸ 3
async function showDay(file) {
  showText("Загружаем афишу...");
  try {
    const films = await getJSON(file);
    showFilms(films);
  } catch (error) {
    showText("Афиши на этот день пока нет");
  }
}
showDay("today.json");
// ◂

// ▸ 4
document.querySelectorAll("[name=day]").forEach((day) => {
  day.addEventListener("click", () => showDay(day.value));
});
// ◂

// ▸ 5
async function loadWeek() {
  const [today, saturday] = await Promise.all([
    getJSON("today.json"),
    getJSON("saturday.json"),
  ]);
  showBest([...today, ...saturday]);
}
loadWeek();
// ◂
