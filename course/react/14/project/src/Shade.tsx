// Окно с тёмным фоном: закрывается крестиком, кликом по фону и клавишей Escape
import { useEffect, useRef, type ReactNode } from "react";

type Props = { onClose: () => void; children: ReactNode };

export default function Shade({ onClose, children }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="shade" onClick={onClose}>
      <div className="window" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Картина крупно"
        onClick={(e) => e.stopPropagation()}>
        {children}
        <button className="close" aria-label="Закрыть" onClick={onClose}>✕</button>
      </div>
    </div>
  );
}
