// Те же поля, что в ответе API
export type SeaMap = { shots: number; left: number; cells: Record<string, "miss" | "hit" | "sunk"> };

// Что получают кнопки: озеро, функцию для сообщения и функцию «обновить карту»
export type Orders = { lake: string; say: (text: string) => void; refresh: () => void };
