// пустая строка: желание годится
export function check(text: unknown): string {
  // ▸ 3
  if (typeof text !== "string") return "Желание пишут словами";
  if (text.trim().length < 3) return "Слишком короткое желание";
  // ◂
  return "";
}
