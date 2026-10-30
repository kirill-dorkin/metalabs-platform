// Начальные данные «Кинотеки» — готовый файл
export enum Genre { Drama = "drama", Comedy = "comedy", Cartoon = "cartoon", Scifi = "scifi" }

export const MOVIES = [
  { id: 1, title: "Белый пароход", year: 1976, genre: Genre.Drama },
  { id: 2, title: "Мульти-пульти", year: 2015, genre: Genre.Cartoon },
  { id: 3, title: "Звёздный путь", year: 2009, genre: Genre.Scifi },
  { id: 4, title: "Бишкек, я люблю тебя", year: 2016, genre: Genre.Comedy },
  { id: 5, title: "Джамиля", year: 1969, genre: Genre.Drama },
];
