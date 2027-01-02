// Табло вылетов. Код готов, менять его не нужно.
const city: string = import.meta.env.VITE_CITY ?? "город не указан";

const flights = [
  { time: "09:20", to: "Ош" },
  { time: "11:45", to: "Алматы" },
  { time: "18:30", to: "Стамбул" },
];

document.querySelector("#app")!.innerHTML =
  `<h1>Вылеты: ${city}</h1><ul>` + flights.map((f) => `<li><b>${f.time}</b><span>${f.to}</span></li>`).join("") + "</ul>";
