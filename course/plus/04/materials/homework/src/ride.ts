// Прокат самокатов. Посадка 30 сом, минута 7 сом.
// От 60 минут вся поездка дешевле на 20%
export function price(minutes: number): number {
  if (!(minutes > 0)) throw new Error("Минут должно быть больше нуля");
  const sum = 30 + minutes * 7;
  return minutes >= 60 ? sum * 0.8 : sum;
}

// чек поездки
export function receipt(rider: string, minutes: number) {
  return { rider, minutes, sum: price(minutes), thanks: "Спасибо, " + rider + "!" };
}

// Шаги 5 и 6: функции canRide и dayReport напишите здесь
