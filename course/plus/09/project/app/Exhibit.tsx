import { notFound } from "next/navigation";
import { memes } from "./data";

export default function Exhibit({ id }: { id: string }) {
  const meme = memes.find((m) => m.id === id);
  // ▸ 5
  if (!meme) notFound();
  // ◂
  return (
    <div className="exhibit">
      <b>{meme?.emoji}</b>
      <h1>{meme?.title}</h1>
      <p>{meme?.text}</p>
    </div>
  );
}
