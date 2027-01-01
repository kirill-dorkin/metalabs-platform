// TypeScript #2 · Самостоятельно · Библиотека — решение
type Author = { name: string; country: string };

interface Book {
  readonly isbn: string;
  title: string;
  author: Author;
  year: number;
  available?: boolean;
}

const bulgakov: Author = { name: "Булгаков", country: "Россия" };
console.log(bulgakov.name);

const master: Book = { isbn: "111", title: "Мастер и Маргарита", author: bulgakov, year: 1967, available: true };
console.log(master.title, master.author.name);

const shelf: Book[] = [
  master,
  { isbn: "222", title: "1984", author: { name: "Оруэлл", country: "Англия" }, year: 1949, available: false },
  { isbn: "333", title: "Маленький принц", author: { name: "Сент-Экзюпери", country: "Франция" }, year: 1943 },
];
console.log(shelf.length);

console.log(shelf.filter((b) => b.available === undefined).map((b) => b.title).join(", "));
console.log(shelf.filter((b) => b.year < 1950).map((b) => b.title).join(", "));
console.log(shelf.map((b) => b.available ?? true).join(", "));

const ratings: Record<string, number> = { "1984": 5, "Маленький принц": 4 };
console.log(Object.values(ratings).reduce((s, r) => s + r, 0));

interface EBook extends Book {
  sizeMb: number;
}
const ebook: EBook = { ...shelf[1], sizeMb: 2 };
console.log(ebook.title, ebook.sizeMb);
