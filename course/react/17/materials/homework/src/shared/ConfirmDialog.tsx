// Диалог подтверждения через портал (React #14)
import { createPortal } from "react-dom";

type Props = { text: string; onYes: () => void; onNo: () => void };

export function ConfirmDialog({ text, onYes, onNo }: Props) {
  return createPortal(
    <div className="overlay">
      <div className="modal">
        <p>{text}</p>
        <div className="row">
          <button onClick={onYes}>Да</button>
          <button className="secondary" onClick={onNo}>Нет</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
