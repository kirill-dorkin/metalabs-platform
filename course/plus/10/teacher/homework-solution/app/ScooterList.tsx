"use client";
import { useState } from "react";
import Link from "next/link";
import type { Scooter } from "./data";

export default function ScooterList({ scooters }: { scooters: Scooter[] }) {
  const [onlyCharged, setOnlyCharged] = useState(false);
  const shown = onlyCharged ? scooters.filter((s) => s.battery >= 50) : scooters;
  return (
    <>
      <button onClick={() => setOnlyCharged(!onlyCharged)}>
        {onlyCharged ? "Показать все" : "Только заряженные"}
      </button>
      <ul className="scooters">
        {shown.map((s) => (
          <li key={s.id}>
            <Link href={`/scooters/${s.id}`}>{s.place}</Link>
            <span className={s.battery < 20 ? "low" : ""}>{s.battery}%</span>
          </li>
        ))}
      </ul>
    </>
  );
}
