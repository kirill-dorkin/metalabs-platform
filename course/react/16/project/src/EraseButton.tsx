// Кнопка «Стереть» под записью
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { eraseNote, type Note } from "./server";

export default function EraseButton({ note }: { note: Note }) {
  const queryClient = useQueryClient();
  // ▸ 5
  const erase = useMutation({
    mutationFn: eraseNote,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["book"] }),
  });
  if (note.mine) return (
    <button className="erase" disabled={erase.isPending}
      onClick={() => erase.mutate(note.id)}>Стереть</button>
  );
  // ◂
  return null;
}
