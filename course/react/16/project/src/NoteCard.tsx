// Запись в книге готова: марка, текст, подпись и место для кнопок
import { Stamp } from "./Art";
import EraseButton from "./EraseButton";
import LikeButton from "./LikeButton";
import type { Note } from "./server";

export default function NoteCard({ note }: { note: Note }) {
  return (
    <li>
      <Stamp id={note.id} />
      <blockquote>{note.text}</blockquote>
      <footer>
        <cite>{note.author}</cite>
        <EraseButton note={note} />
        <LikeButton note={note} />
      </footer>
    </li>
  );
}
