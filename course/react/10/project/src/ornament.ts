// Цвета войлока и узор готовы. threads: нитки в коробке, сюда можно вписать свой цвет
export const threads = ["#ffb000", "#2f6fe4", "#fff6e0", "#1f9d61", "#c9152f", "#2a1620"];

const felt: Record<string, string> = { d: "#2a1620", r: "#c9152f", c: "#fff6e0", o: "#ffb000" };
const paint = (rows: string[]) => rows.join("").split("").map((letter) => felt[letter]);

// Четверть ковра, 8 на 8 клеток
export const start = paint(["dddddddd", "dodododo", "ddrrrccc", "dorrrcrc", "ddrrrcrr", "docccorr", "ddcrrroc", "doccrrco"]);
// Ковёр без узора, с одной каймой
export const clean = paint(["dddddddd", "dodododo", "ddrrrrrr", "dorrrrrr", "ddrrrrrr", "dorrrrrr", "ddrrrrrr", "dorrrrrr"]);

// Сколько раз узор считали: это число видно под ковром
export const work = { times: 0 };

// Из четверти делает весь ковёр, 16 на 16. n: номер клетки в четверти
export function mirror(quarter: string[]) {
  work.times += 1;
  const line = [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0];
  return line.flatMap((y) => line.map((x) => ({ n: y * 8 + x, color: quarter[y * 8 + x] })));
}
