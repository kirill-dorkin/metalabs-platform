// Охранник у лифта: стоит перед каждым этажом (см. Routes в App.tsx)
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useSession } from "./session";

export default function Guard({ children }: { children: ReactNode }) {
  // ▸ 4
  const { pass } = useSession();
  const { pathname } = useLocation();
  if (!pass) {
    return <Navigate to={"/desk?to=" + pathname} replace />;
  }
  // ◂
  return <>{children}</>;
}
