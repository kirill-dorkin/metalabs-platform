// Свои хуки для данных: компоненты не знают про ключи кэша и функции API — только «дай заказы».
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

// ═══ ЭТАП 2 · ЗАКАЗЫ
// Заказы сегодня. refetchInterval — опрашиваем сервер каждые 5 секунд: новые заказы появляются сами.
export function useOrders() {
  return useQuery({ queryKey: ["orders"], queryFn: api.getOrders, refetchInterval: 5000 });
}

