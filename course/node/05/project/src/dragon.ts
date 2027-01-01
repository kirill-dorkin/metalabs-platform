// Горки «Дракон»: билеты, физика и поездка. Всё готово, main.ts зовёт эти функции
type Rider = { name: string; height: number };

const riders: string[] = [];

export function sellTicket({ name, height }: Rider) {
  riders.push(name);
  return {
    ticket: "🎫 Горки «Дракон»: " + name,
    seat: riders.length,
    advice: height > 185 ? "В тоннеле пригнитесь" : "Держите телефон крепче",
  };
}

// скорость внизу спуска: корень из 2gh, трение не считаем
export function speed(drop: number) {
  const kmh = Math.round(Math.sqrt(2 * 9.8 * drop) * 3.6);
  const like = kmh < 70 ? "🛵 как мопед" : kmh < 100 ? "🐎 быстрее лошади" : kmh < 200 ? "🐆 как гепард" : "🏎️ как гоночная машина";
  return { drop: drop + " м", speed: kmh + " км/ч", like };
}

export function startRide() {
  if (!riders.length) return { ride: "🐉 Дракон уехал пустым" };
  return {
    ride: "🐉 Три, два, один, поехали!",
    riders,
    photo: "📸 " + riders[0] + ": ААААААААА!",
  };
}
