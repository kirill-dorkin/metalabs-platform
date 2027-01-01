// Каркас готов: адреса отеля и кнопка «Обновить». Она делает то же, что F5: React забывает всё и начинает сначала
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Facade } from "./Art";
import Backstage from "./Backstage";
import Desk from "./Desk";
import Floor from "./Floor";
import Guard from "./Guard";
import { FLOORS } from "./hotel";
import { SessionProvider } from "./session";
import Wallet from "./Wallet";

function AddressBar({ reload }: { reload: () => void }) {
  const { pathname, search } = useLocation();
  return (
    <div className="bar">
      <p><span>hotel-bars.kg</span><b>{pathname + search}</b></p>
      <button onClick={reload}>Обновить</button>
    </div>
  );
}

function Hotel({ reload }: { reload: () => void }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  }));
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SessionProvider>
          <AddressBar reload={reload} />
          <main>
            <div className="stage">
              <Routes>
                <Route path="/" element={<Facade />} />
                <Route path="/desk" element={<Desk />} />
                <Route path="/:id" element={<Guard><Floor /></Guard>} />
              </Routes>
            </div>
            <nav aria-label="Лифт">
              <NavLink to="/">Улица</NavLink>
              {FLOORS.map((f) => <NavLink key={f.id} to={"/" + f.id}>{f.name}</NavLink>)}
            </nav>
            <Wallet />
            <Backstage />
          </main>
        </SessionProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default function App() {
  const [visit, setVisit] = useState(1);
  return <Hotel key={visit} reload={() => setVisit(visit + 1)} />;
}
