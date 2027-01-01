// Готово заранее: элементы страницы и функции, которые её меняют
const lamps = document.querySelectorAll(".lamp");
const car = document.querySelector("#car");
const clock = document.querySelector("#clock");
const text = document.querySelector("#text");
const startButton = document.querySelector("#start");
const gasButton = document.querySelector("#gas");
let timer; // секундомер
let time = 0; // сколько миллисекунд прошло
let best = Infinity; // лучшее время
let early = true; // огни ещё не погасли

function show(message) {
  text.textContent = message;
}

function lampsOff() {
  lamps.forEach((lamp) => lamp.classList.remove("on"));
  early = false;
}

function showResult(result) {
  best = Math.min(best, result);
  document.querySelector("#best").textContent = best + " мс";
  if (result < 300) show("Реакция как у гонщика!");
  else if (result < 500) show("Отличный старт!");
  else show("Машина поехала. Сможете быстрее?");
}

// Нажали «Газ!» раньше сигнала: педаль не работает одну секунду
gasButton.addEventListener("click", (event) => {
  gasButton.disabled = true;
  if (early) {
    event.stopImmediatePropagation();
    show("Рано! Педаль отключена на секунду");
    setTimeout(() => (gasButton.disabled = false), 1000);
  }
});

// ▸ 1
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// ◂

// Кнопка «Старт» запускает play. Начало готово, остальное пишете вы
async function play() {
  clearInterval(timer);
  time = 0;
  clock.textContent = "0 мс";
  lampsOff();
  early = true;
  startButton.disabled = true;
  gasButton.disabled = false;
  gasButton.focus();
  show("Следите за огнями");

  // ▸ 2
  for (const lamp of lamps) {
    await wait(600);
    lamp.classList.add("on");
  }
  // ◂

  // ▸ 3
  await wait(1000 + Math.random() * 3000);
  lampsOff();
  show("Газ!");
  // ◂

  // ▸ 4
  timer = setInterval(() => {
    time += 10;
    clock.textContent = time + " мс";
  }, 10);
  // ◂

  startButton.disabled = false;
}
startButton.addEventListener("click", play);

// ▸ 5
async function go() {
  clearInterval(timer);
  showResult(time);
  car.classList.add("go");
  await wait(2000);
  car.classList.remove("go");
}
gasButton.addEventListener("click", go);
// ◂
