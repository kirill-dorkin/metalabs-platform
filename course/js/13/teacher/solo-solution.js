// JavaScript #13 · Самостоятельно · Сеансы в кино — решение
const sessions = [
  { film: "Дюна", time: "12:00", seats: 0 },
  { film: "Тачки", time: "15:30", seats: 12 },
  { film: "Мстители", time: "18:00", seats: 4 },
  { film: "Тачки", time: "20:15", seats: 30 },
];

const free = sessions.find((s) => s.seats > 0);
console.log(free.film, free.time);

console.log(sessions.findIndex((s) => s.film === "Мстители"));

console.log(sessions.some((s) => s.seats === 0));

console.log(sessions.every((s) => s.seats < 50));

console.log(sessions.map((s) => s.film).includes("Дюна"));

const vip = { ...sessions[2], seats: 2 };
console.log(vip.seats, sessions[2].seats);

const booked = sessions.map((s) => (s.time === "18:00" ? { ...s, seats: s.seats - 1 } : s));
console.log(booked[2].seats, sessions[2].seats);

const all = [...sessions, { film: "Дюна", time: "22:00", seats: 50 }];
console.log(all.length, all.every((s) => s.seats < 50));
