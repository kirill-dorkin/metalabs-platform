// Ваша часть. Функции light, say и showDelay уже готовы, они в файле board.js

// ▸ 1
const city = document.querySelector(".flight .city");
say("Ближайший рейс: " + city.textContent);
// ◂

// ▸ 2
const flights = document.querySelectorAll(".flight");
flights.forEach((flight) => light(flight, "yellow"));
// ◂

// ▸ 3
const late = document.querySelectorAll(".flight.late");
late.forEach((flight) => light(flight, "red"));
// ◂

// ▸ 4
let minutes = 0;
document.querySelectorAll(".wait").forEach((wait) => {
  minutes += Number(wait.textContent);
});
showDelay(minutes);
// ◂

// ▸ 5
function findFlight(number) {
  const flight = document.querySelector("#" + number);
  if (flight === null) {
    say("Рейса " + number + " сегодня нет");
  } else {
    light(flight, "green");
  }
}
// ◂
