// Свой хук: избранное переживает F5
import { useEffect, useState } from "react";

export function useFavorites() {
  const [favs, setFavs] = useState<number[]>(() => {
    const saved = localStorage.getItem("favs");
    return saved === null ? [] : JSON.parse(saved);
  });

  useEffect(() => {
    localStorage.setItem("favs", JSON.stringify(favs));
  }, [favs]);

  function toggle(id: number) {
    setFavs(favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]);
  }

  return { favs, toggle };
}
