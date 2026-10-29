// Свой хук: счётчик с границами
import { useState } from "react";

export function useCounter(initial: number, min: number, max: number) {
  const [value, setValue] = useState(initial);
  const inc = () => setValue((v) => Math.min(max, v + 1));
  const dec = () => setValue((v) => Math.max(min, v - 1));
  return { value, inc, dec };
}
