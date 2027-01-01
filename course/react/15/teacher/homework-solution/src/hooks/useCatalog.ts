// Хуки запросов: компоненты не знают про ключи и адреса
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchDetails, fetchProducts } from "../api";

const MINUTE = 60_000;

export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: MINUTE });
}

export function useProducts(cat: string | null, cheapFirst: boolean) {
  return useQuery({
    queryKey: ["products", cat],
    queryFn: () => fetchProducts(cat!),
    enabled: cat !== null,
    staleTime: MINUTE,
    placeholderData: keepPreviousData,
    select: (list) => (cheapFirst ? [...list].sort((a, b) => a.price - b.price) : list),
  });
}

export function useDetails(id: number) {
  return useQuery(detailsQuery(id));
}

// ── БОНУС · ЗАГРУЗКА ЗАРАНЕЕ ── настройки нужны и для наведения; без бонуса они прямо внутри useDetails
export const detailsQuery = (id: number) => ({
  queryKey: ["details", id],
  queryFn: () => fetchDetails(id),
  staleTime: MINUTE,
});
