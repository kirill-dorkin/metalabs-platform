// Заголовок вкладки для страницы
import { useEffect } from "react";

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title + " · Привычки";
  }, [title]);
}
