// Касса кофейни. Функции готовы, но их ещё никто не проверял
export function total(price: number, count: number): number {
  return price * count;
}

export function makeOrder(drink: string, price: number, count: number) {
  return { drink, count, sum: total(price, count) };
}

// скидка 10% от 1000 сом
export function discount(sum: number): number {
  return sum >= 1000 ? sum / 10 : 0;
}

// сдача с наличных
export function change(sum: number, cash: number): number {
  if (cash < sum) throw new Error("Не хватает " + (sum - cash) + " сом");
  return cash - sum;
}

// с 15 до 17 часов напитки за полцены
export function happyHour(price: number, hour: number): number {
  return hour >= 15 && hour < 17 ? price / 2 : price;
}
