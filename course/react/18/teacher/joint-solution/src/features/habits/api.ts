// Фича «привычки»: ключи, запросы и мутации — в одном месте
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addHabit, checkIn, deleteHabit, getHabits, resetWeek, updateHabit, type Habit } from "../../shared/server";

export const habitKeys = { all: ["habits"] as const };

export function useHabits<T = Habit[]>(select?: (list: Habit[]) => T) {
  return useQuery({ queryKey: habitKeys.all, queryFn: getHabits, staleTime: 30_000, select });
}

export function useAddHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addHabit,
    onSuccess: () => qc.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: checkIn,
    onMutate: async (id: number) => {
      await qc.cancelQueries({ queryKey: habitKeys.all });
      const prev = qc.getQueryData<Habit[]>(habitKeys.all);
      qc.setQueryData<Habit[]>(habitKeys.all, (old) =>
        old?.map((h) => (h.id === id ? { ...h, done: h.done + 1, doneToday: true } : h))
      );
      return { prev };
    },
    onError: (_e, _id, ctx) => qc.setQueryData(habitKeys.all, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

export function useUpdateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateHabit,
    onSuccess: (updated) =>
      qc.setQueryData<Habit[]>(habitKeys.all, (old) => old?.map((h) => (h.id === updated.id ? updated : h))),
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteHabit,
    onSuccess: () => qc.invalidateQueries({ queryKey: habitKeys.all }),
  });
}

export function useResetWeek() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: resetWeek,
    onSuccess: (list) => qc.setQueryData(habitKeys.all, list),
  });
}
