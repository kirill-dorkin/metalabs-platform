// JavaScript #23 · Самостоятельно · Прогноз погоды — решение
async function main() {
  const res = await fetch("weather.json");
  console.log(res.ok);

  const data = await res.json();
  console.log(data.city + ": " + data.temp + "°");

  console.log(data.days.map((d) => d.day).join(", "));

  console.log(Math.max(...data.days.map((d) => d.temp)));

  console.log(data.days.filter((d) => d.temp >= 18).map((d) => d.day).join(", "));

  async function getJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  }
  try {
    const forecast = await getJSON("forecast.json");
    console.log(forecast.city);
  } catch (error) {
    console.log("Нет данных: " + error.message);
  }

  const [osh, naryn] = await Promise.all([
    getJSON("osh.json"),
    getJSON("naryn.json"),
  ]);
  console.log(osh.city + " " + osh.temp + "°, " + naryn.city + " " + naryn.temp + "°");

  const options = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ city: "Бишкек", temp: 20 }),
  };
  console.log(options.method, options.body);
}

main();
