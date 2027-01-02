"use client";
import { useState } from "react";

export default function Price({ start, minute }: { start: number; minute: number }) {
  const [time, setTime] = useState(20);
  return (
    <label>
      {time} мин: {start + minute * time} сом
      <input type="range" min={1} max={60} value={time} onChange={(e) => setTime(Number(e.target.value))} />
    </label>
  );
}
