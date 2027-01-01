// Готовая часть: берёт переменные из script.js и рисует их. Переменной ещё нет: место остаётся пустым
{
  const flight = {
    passenger: typeof passenger !== "undefined" ? passenger : "",
    flightNumber: typeof flightNumber !== "undefined" ? flightNumber : "",
    cityTo: typeof cityTo !== "undefined" ? cityTo : "",
    gate: typeof gate !== "undefined" ? gate : "",
    flightStatus: typeof flightStatus !== "undefined" ? flightStatus : "",
  };

  // талон
  document.querySelectorAll("[data-show]").forEach((place) => { place.textContent = flight[place.dataset.show]; });

  // табло: каждая буква на своей пластинке
  document.querySelectorAll("[data-flaps]").forEach((row) => {
    const text = String(flight[row.dataset.flaps]).toUpperCase().slice(0, 18);
    row.setAttribute("role", "img");
    row.setAttribute("aria-label", text || "пусто");
    for (const letter of text.padEnd(11)) {
      const flap = document.createElement("i");
      flap.textContent = letter;
      flap.style.animationDelay = row.children.length * 40 + "ms";
      row.append(flap);
    }
  });

  // громкая связь: числа другим цветом, как в консоли
  for (const words of said) {
    const line = document.createElement("li");
    words.forEach((word, i) => {
      const part = document.createElement(typeof word === "number" ? "b" : "span");
      part.textContent = (i ? " " : "") + word;
      line.append(part);
    });
    document.getElementById("said").append(line);
  }

  // самолёт: статуса нет, стоит; «Посадка» и другие, подъехал трап; «В полёте», взлетел
  const status = String(flight.flightStatus).toLowerCase();
  document.body.dataset.plane = /пол[её]т|взл[её]т|летит/.test(status) ? "fly" : status ? "board" : "wait";
}
