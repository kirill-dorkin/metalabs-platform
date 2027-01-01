// Сердечки под записью. У своей записи их можно только посмотреть
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "./Art";
import { sendLike, type Note } from "./server";

export default function LikeButton({ note }: { note: Note }) {
  const queryClient = useQueryClient();
  // ▸ 4
  const like = useMutation({
    mutationFn: sendLike,
    onSuccess: ({ id, likes }) =>
      queryClient.setQueryData<Note[]>(["book", "notes"], (old) =>
        old?.map((n) => (n.id === id ? { ...n, likes } : n))),
  });
  if (!note.mine) return (
    <button onClick={() => like.mutate(note.id)}>
      <Heart /> {note.likes}
    </button>
  );
  // ◂
  return <p className="like"><Heart /> {note.likes}</p>;
}
