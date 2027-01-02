// Прибор на крыше: готовый файл, его не трогаем.
export type Weather = { temp: number; wind: number };

// every: как часто прибор присылает показание, в миллисекундах. Проверка ставит сюда меньшее число
export const settings = { every: 1000 };

const DATA: Weather[] = [
  { temp: 18, wind: 4 },
  { temp: 19, wind: 6 },
  { temp: 17, wind: 9 },
  { temp: 15, wind: 12 },
];

export const sensor = {
  reads: 0, // сколько раз прибор включали: по этому числу видно, работает ли он
  read(): Weather {
    this.reads += 1;
    return DATA[this.reads % DATA.length];
  },
};
