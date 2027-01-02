// Ник для игры из имени игрока.
// Правила: маленькие буквы; вместо каждого пробела знак _;
// не длиннее 12 знаков; пустое имя нельзя.
// Функция готова, но в ней спрятаны три ошибки
export function makeNick(name: string): string {
  if (name === "") throw new Error("Имя пустое");
  let nick = name.trim().toLowerCase().replace(" ", "_");
  if (nick.length >= 12) nick = nick.slice(0, 11);
  return nick;
}
