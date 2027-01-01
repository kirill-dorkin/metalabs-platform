import { createContext, useContext, useState, type ReactNode } from "react";
import { everyone, floors, type Person } from "./people";
import { DarkWindow, LightWindow } from "./Window";

// awake: кто не спит, sleep: уложить одного, wake: разбудить всех
type HomeValue = {
  awake: string[];
  sleep: (name: string) => void;
  wake: () => void;
};

// ▸ 1
const HomeContext = createContext<HomeValue | null>(null);

function useHome() {
  const home = useContext(HomeContext);
  if (!home) throw new Error("Дом стоит вне HomeProvider");
  return home;
}
// ◂

function HomeProvider({ children }: { children: ReactNode }) {
  const [awake, setAwake] = useState(everyone);
  const sleep = (name: string) => setAwake(awake.filter((n) => n !== name));
  const wake = () => setAwake(everyone);

  return (
    <div className={awake.length > 0 ? "street" : "street night"}>
      // ▸ 2
      <HomeContext.Provider value={{ awake, sleep, wake }}>
        {children}
      </HomeContext.Provider>
      // ◂
    </div>
  );
}

function Flat({ person }: { person: Person }) {
  // ▸ 3
  const { awake, sleep } = useHome();
  if (awake.includes(person.name)) {
    return (
      <LightWindow person={person} onClick={() => sleep(person.name)} />
    );
  }
  // ◂
  return <DarkWindow person={person} />;
}

// House и Floor про свет в окнах не знают и ничего о нём не передают
function Floor({ people }: { people: Person[] }) {
  return <div className="floor">{people.map((person) => <Flat key={person.name} person={person} />)}</div>;
}

function House() {
  return <div className="house">{floors.map((people, i) => <Floor key={i} people={people} />)}</div>;
}

function Counter() {
  // ▸ 4
  const { awake } = useHome();
  if (awake.length > 0) {
    return <p className="counter">Не спят: {awake.length}</p>;
  }
  // ◂
  return <p className="counter">Все спят</p>;
}

function Morning() {
  // ▸ 5
  const { awake, wake } = useHome();
  if (awake.length === 0) {
    return <button className="morning" onClick={wake}>Доброе утро!</button>;
  }
  // ◂
  return <p className="hint">Нажмите на светлое окно: там лягут спать</p>;
}

export default function App() {
  return (
    <main>
      <h1>Спокойной ночи, дом!</h1>
      <HomeProvider>
        <Counter />
        <House />
        <Morning />
      </HomeProvider>
    </main>
  );
}
