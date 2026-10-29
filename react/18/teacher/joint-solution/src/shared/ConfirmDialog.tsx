// Диалог подтверждения: портал + Escape
import { useEffect } from "react";
import { createPortal } from "react-dom";

type Props = { text: string; onYes: () => void; onNo: () => void };

export function ConfirmDialog({ text, onYes, onNo }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onNo();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);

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
