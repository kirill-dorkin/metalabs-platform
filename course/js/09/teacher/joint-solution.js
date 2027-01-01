// JavaScript #9 · Практика урока · Плейлист — решение
const playlist = ["Звёзды", "Ночной город", "Дождь"];
console.log(playlist.length);

console.log(playlist[0], playlist.at(-1));

playlist[1] = "Горы";
console.log(playlist.join(", "));

const newLength = playlist.push("Утро");
console.log(newLength, playlist.join(", "));

playlist.unshift("Интро");
console.log(playlist[0], playlist.length);

console.log(playlist.pop());
console.log(playlist.shift());
console.log(playlist.join(", "));

console.log(playlist.includes("Дождь"), playlist.indexOf("Горы"));

const genres = "Рок, Поп, Джаз".split(", ");
console.log(genres.length, genres[1]);

console.log(playlist.join(" → "));
