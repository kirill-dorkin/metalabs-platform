// React #14 · Самостоятельно · Профиль и настройки — решение
import { useCallback, useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { ErrorBoundary } from "./ErrorBoundary";
import { useCounter } from "./hooks/useCounter";
import { useDebounce } from "./hooks/useDebounce";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useToggle } from "./hooks/useToggle";

function Avatar({ name }: { name: string }) {
  if (name.length > 12) throw new Error("Слишком длинное имя");
  return <div className="avatar">{name[0] ?? "?"}</div>;
}

export default function App() {
  const [dark, toggleDark] = useToggle();
  const notify = useCounter(1, 0, 2);
  const [name, setName] = useLocalStorage("name", "");
  const shown = useDebounce(name, 300);
  const [asking, setAsking] = useState(false);

  const no = useCallback(() => setAsking(false), []);
  function yes() {
    console.log("Аккаунт удалён");
    setAsking(false);
  }

  return (
    <main className={dark ? "dark" : ""}>
      <h1>Профиль</h1>
      <ErrorBoundary fallback={<p className="fallback">Аватар не загрузился</p>}>
        <Avatar name={shown} />
      </ErrorBoundary>
      <input placeholder="Имя" value={name} onChange={(e) => setName(e.target.value)} />
      <p className="preview">Привет, {shown || "гость"}</p>
      <div className="row">
        <button className="secondary" onClick={notify.dec}>−</button>
        <p className="notify">Уведомлений в день: {notify.value}</p>
        <button className="secondary" onClick={notify.inc}>+</button>
      </div>
      <div className="row">
        <button className="secondary" onClick={toggleDark}>Тема</button>
        <button onClick={() => setAsking(true)}>Удалить аккаунт</button>
      </div>
      {asking && <ConfirmDialog text="Точно удалить?" onYes={yes} onNo={no} />}
    </main>
  );
}
