import Link from "next/link";
import { memes } from "./data";

// ▸ 1
export default function Hall() {
  return (
    <div className="hall">
      {memes.map((meme) => (
        <Link key={meme.id} href={`/memes/${meme.id}`}>
          <b>{meme.emoji}</b>
          {meme.title}
        </Link>
      ))}
    </div>
  );
}
// ◂
