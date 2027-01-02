const long = (value: unknown, size: number) => typeof value === "string" && value.trim().length >= size;

export function check(model: unknown, problem: unknown) {
  return {
    model: long(model, 2) ? "" : "Модель от двух букв",
    problem: long(problem, 10) ? "" : "Опишите поломку: от десяти букв",
  };
}
