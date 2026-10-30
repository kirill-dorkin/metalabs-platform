// JavaScript #23 · Самостоятельно · Прогноз погоды — решение
console.log(JSON.stringify(["Пн", "Вт"]));
console.log(typeof JSON.parse("42"));

async function main() {
  const res = await fetch("weather.json");
  console.log(res.ok);

  const data = await res.json();
  console.log(data.city + ": " + data.temp + "°");

  console.log(data.days.map((d) => d.day).join(", "));

  console.log(Math.max(...data.days.map((d) => d.temp)));

  console.log(data.days.filter((d) => d.temp >= 18).map((d) => d.day).join(", "));

  try {
    const r = await fetch("forecast.json");
    if (!r.ok) throw new Error(r.status);
  } catch (err) {
    console.log("Нет данных: " + err.message);
  }
}

main();
