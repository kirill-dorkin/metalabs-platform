// Готово: тип товара, строка для вывода и сценарий.
// Сценарий это команды, которые программа выполнит без слов из терминала
export type Product = { id: number; title: string; price: number };

// «3. Uno, 450 сом»
export const line = (p: Product) => p.id + ". " + p.title + ", " + p.price + " сом";

export const scenario = [
  ["list"],
  ["fly"],
  ["price", "2", "810"],
  ["price", "9", "100"],
  ["price", "2", "0"],
  ["price", "2", "даром"],
  ["csv"],
  // БОНУС: свои команды добавляйте сюда
  ["remove", "3"],
  ["remove", "9"],
  ["find", "ЛАМП"],
  ["find", "uno"],
];
