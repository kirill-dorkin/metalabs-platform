// Ник для игры из имени игрока.
// Правила: маленькие буквы; вместо каждого пробела знак _;
// не длиннее 12 знаков; пустое имя нельзя.
export function makeNick(name: string): string {
  const clean = name.trim();
  if (clean === "") throw new Error("Имя пустое");
  return clean.toLowerCase().replaceAll(" ", "_").slice(0, 12);
}
