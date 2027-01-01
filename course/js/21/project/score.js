// ▸ 3
export function points(dice) {
  let sum = 0;
  for (const n of dice) {
    sum += n;
  }
  return sum;
}
export default function winner(you, bot) {
  if (you > bot) return "Вы победили!";
  if (you < bot) return "Победил робот";
  return "Ничья";
}
// ◂
