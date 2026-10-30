// Свои хуки запросов: компоненты не знают про ключи и функции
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
    select: (d) => (cheapFirst ? [...d].sort((a, b) => a.price - b.price) : d),
  });
}

export function useDetails(id: number | null) {
  return useQuery({ queryKey: ["details", id], queryFn: () => fetchDetails(id!), enabled: id !== null, staleTime: MINUTE });
}

export const detailsQuery = (id: number) => ({ queryKey: ["details", id], queryFn: () => fetchDetails(id), staleTime: MINUTE });
