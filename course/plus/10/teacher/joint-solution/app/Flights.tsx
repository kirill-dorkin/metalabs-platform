"use client";
import { useState } from "react";
import type { Flight } from "./data";

export default function Flights({ flights }: { flights: Flight[] }) {
  const [city, setCity] = useState("");
  const found = flights.filter((flight) => flight.city.toLowerCase().includes(city.toLowerCase()));
  return (
    <>
      <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Город" aria-label="Город" />
      <ul className="board">
        {found.map((flight) => (
          <li key={flight.id}>
            <span>{flight.time}</span>
            <b>{flight.city}</b>
            <span>выход {flight.gate}</span>
            <span>{flight.status}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
