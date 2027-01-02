// Готово: комнаты. online: false значит, что лампа не отвечает.
export type Room = { id: number; name: string; on: boolean; online: boolean };

export const startRooms: Room[] = [
  { id: 1, name: "Кухня", on: true, online: true },
  { id: 2, name: "Спальня", on: false, online: true },
  { id: 3, name: "Коридор", on: false, online: false },
  { id: 4, name: "Балкон", on: true, online: true },
];
