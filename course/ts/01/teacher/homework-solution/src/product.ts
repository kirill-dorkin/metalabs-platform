export const ratings = [5, 4, 3];

export function getRating(list: number[]) {
  let sum = 0;
  for (const mark of list) {
    sum += mark;
  }
  return sum / list.length;
}
