// JavaScript #11 · Самостоятельно · Карточка фильма — решение
const film = { title: "Интерстеллар", year: 2014, rating: 8.6, genres: ["фантастика", "драма"] };
console.log(film.title + " (" + film.year + ")");

console.log(film.genres.length, film.genres[0]);

film.rating = 8.7;
film.watched = true;
console.log(film.rating, film.watched);

const field = "year";
console.log(film[field]);

console.log(Object.keys(film).length);

film.director = { name: "Нолан", country: "UK" };
console.log(film.director.name);

console.log(film.awards?.oscar);

const films = [
  { title: "Маска", rating: 6.9 },
  { title: "Интерстеллар", rating: 8.7 },
  { title: "Титаник", rating: 7.9 },
];
let best = films[0];
for (const f of films) {
  if (f.rating > best.rating) best = f;
}
console.log(best.title);
