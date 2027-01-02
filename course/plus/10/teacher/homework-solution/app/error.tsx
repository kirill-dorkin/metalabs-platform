"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <h1>Самокаты не отвечают</h1>
      <button onClick={() => retry()}>Повторить</button>
    </>
  );
}
