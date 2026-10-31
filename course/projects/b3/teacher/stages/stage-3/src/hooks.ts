// Свои хуки для данных: компоненты не знают про ключи кэша и функции API — только «дай заказы».
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
// ═══ ЭТАП 3 · СМЕНА СТАТУСА
import type { OrderStatus } from "./api";

// ═══ ЭТАП 2 · ЗАКАЗЫ
// Заказы сегодня. refetchInterval — опрашиваем сервер каждые 5 секунд: новые заказы появляются сами.
export function useOrders() {
  return useQuery({ queryKey: ["orders"], queryFn: api.getOrders, refetchInterval: 5000 });
}

// ═══ ЭТАП 3 · СМЕНА СТАТУСА
export function useOrder(id: number) {
  return useQuery({ queryKey: ["orders", id], queryFn: () => api.getOrder(id) });
}

// Перевести заказ в другой статус. После ответа — обновить кэш:
// карточку заказа кладём сразу (setQueryData), список — перезапрашиваем (invalidate).
export function useSetStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) => api.setOrderStatus(id, status),
    onSuccess: (order) => {
      qc.setQueryData(["orders", order.id], order);
      qc.invalidateQueries({ queryKey: ["orders"], exact: true });
    },
  });
}

