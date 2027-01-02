"use client";

type Props = { retry: () => void };

export default function BoardError({ retry }: Props) {
  return (
    <>
      <h1>Табло не отвечает</h1>
      <button onClick={() => retry()}>Спросить ещё раз</button>
    </>
  );
}
