// Готовые экраны приставки: выключен, помехи, запылился
export function Off() {
  return (
    <div className="screen off">
      <p>Нет сигнала</p>
    </div>
  );
}

export function Noise() {
  return (
    <div className="screen noise">
      <p role="status">Читаю картридж…</p>
    </div>
  );
}

export function Dust({ text, onBlow }: { text: string; onBlow: () => void }) {
  return (
    <div className="screen dust">
      <p role="alert">{text}</p>
      <button onClick={onBlow}>Подуть</button>
    </div>
  );
}
