// Окно через портал: закрывают фон и кнопка
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = { title: string; price: number; onClose: () => void; children: ReactNode };

export function Modal({ title, price, onClose, children }: Props) {
  return createPortal(
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{price} сом</p>
        {children}
        <button onClick={onClose}>Закрыть</button>
      </div>
    </div>,
    document.body
  );
}
