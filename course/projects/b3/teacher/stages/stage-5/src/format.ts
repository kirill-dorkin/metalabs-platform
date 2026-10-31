// ═══ Готовый файл, НЕ трогаем ═══ Помощники для чисел и времени.

// 1250 → «1 250 сом»
export const money = (n: number) => `${n.toLocaleString("ru-RU")} сом`;

// Сколько минут прошло с момента ISO-строки
export const minutesAgo = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));

// «только что», «5 мин назад», «1 ч 20 мин назад»
export function timeAgo(iso: string) {
  const m = minutesAgo(iso);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  return `${Math.floor(m / 60)} ч ${m % 60} мин назад`;
}

// «08:15»
export const clock = (iso: string) => new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
