// ▸ 4
"use client";
import { useState } from "react";

export default function Degrees({ value }: { value: number }) {
  const [hot, setHot] = useState(false);
  const other = Math.round(value * 1.8 + 32);
  return (
    <button onClick={() => setHot(!hot)}>
      {hot ? `${other} F` : `${value} C`}
    </button>
  );
}
// ◂
