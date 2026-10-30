// JavaScript #14 · Самостоятельно · Плейлист — решение

console.log(document.querySelector("h1").textContent);
console.log(document.querySelector("#now").textContent);

const tracks = document.querySelectorAll(".track");
console.log(tracks.length);

document.querySelectorAll(".track .title").forEach((t) => console.log(t.textContent));

const plays = document.querySelectorAll(".plays");
let total = 0;
plays.forEach((p) => {
  total += Number(p.textContent);
});
console.log(total);

const favs = document.querySelectorAll(".track.fav");
console.log(favs.length);
document.querySelectorAll(".fav .title").forEach((t) => console.log(t.textContent));

const numbers = [...plays].map((p) => Number(p.textContent));
console.log(Math.max(...numbers));

const lyrics = document.querySelector("#lyrics");
if (lyrics === null) {
  console.log("Текст песни не найден");
}
