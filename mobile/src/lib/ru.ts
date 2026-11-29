// Окончания по числу: plural(3, 'день', 'дня', 'дней') → «дня»; 11–14 всегда третья форма.
export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a >= 11 && a <= 14) return many;
  return b === 1 ? one : b >= 2 && b <= 4 ? few : many;
}
