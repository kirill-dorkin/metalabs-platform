"use client";

export default function Share() {
  const title = process.env.NEXT_PUBLIC_TITLE ?? "Пицца или бургер?";
  return (
    <button onClick={() => navigator.clipboard.writeText(`${title} ${location.href}`)}>
      Поделиться
    </button>
  );
}
