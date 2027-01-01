// Оценки покупателей на JavaScript. Запустится, но ответ неверный.
// Переименуйте файл в product.ts (шаг 6 в main.ts):
// TypeScript покажет, что исправить.

export const ratings = [5, 4, "3"];

export function getRating(list) {
  let sum = 0;
  for (const mark of list) {
    sum += mark;
  }
  return sum / list.lenght;
}
