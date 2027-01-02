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

// Шаг 5: функцию happyHour напишите здесь, но сначала её тест
