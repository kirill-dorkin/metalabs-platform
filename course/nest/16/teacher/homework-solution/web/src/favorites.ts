// Избранное нужно двум страницам: один ключ, один кэш. Гость запрос не отправляет
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useAuth } from "./auth";

export function useFavorites() {
  const { token } = useAuth();
  return useQuery({ queryKey: ["favorites"], queryFn: api.favorites, enabled: !!token, staleTime: 30_000 });
}
