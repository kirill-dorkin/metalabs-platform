// ── БОНУС · РАМКА РАЗДЕЛА ──
import type { ReactNode } from "react";

export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <p>Доставка бесплатно от 1000 сом</p>
      {children}
    </>
  );
}
