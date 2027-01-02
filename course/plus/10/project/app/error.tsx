"use client";

// ▸ 5
type Props = { retry: () => void };

export default function Lost({ retry }: Props) {
  return (
    <main>
      <h1>Связь со станцией пропала</h1>
      <button onClick={() => retry()}>Позвать ещё раз</button>
    </main>
  );
}
// ◂
