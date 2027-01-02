// Лот аукциона: готовый файл, его не трогаем.
export type Lot = { title: string; price: number; leader: string };

// leader: чья ставка сейчас самая высокая. Пустая строка: ставок ещё нет
export const firstLot: Lot = { title: "Гитара с автографом", price: 500, leader: "" };

// через сколько миллисекунд тишины лот продан. Проверка ставит сюда меньшее число
export const settings = { soldAfter: 10_000 };
