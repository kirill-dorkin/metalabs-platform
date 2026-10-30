// JavaScript #19 · Самостоятельно · «Посмотреть позже» — решение
const films = [
  { id: 1, title: "Маска", genre: "comedy" },
  { id: 2, title: "Титаник", genre: "drama" },
  { id: 3, title: "Один дома", genre: "comedy" },
  { id: 4, title: "Интерстеллар", genre: "drama" },
  { id: 5, title: "Зверополис", genre: "family" },
];
let watch = [];
let genre = "all";
const filmsEl = document.querySelector("#films");
const watchEl = document.querySelector("#watch");
const titleEl = document.querySelector("#watchTitle");
console.log(films.length);

const renderFilms = () => {
  filmsEl.innerHTML = "";
  films
    .filter((f) => genre === "all" || f.genre === genre)
    .forEach((f) => {
      const card = document.createElement("article");
      card.className = "card";
      const h = document.createElement("h3");
      h.textContent = f.title;
      const btn = document.createElement("button");
      btn.textContent = "+ в список";
      btn.addEventListener("click", () => addToWatch(f));
      card.append(h, btn);
      filmsEl.append(card);
    });
};

const renderWatch = () => {
  watchEl.innerHTML = "";
  watch.forEach((f) => {
    const li = document.createElement("li");
    li.textContent = f.title;
    const del = document.createElement("button");
    del.textContent = "✕";
    del.addEventListener("click", () => {
      watch = watch.filter((w) => w.id !== f.id);
      renderWatch();
      console.log("Убран: " + f.title + " (" + watch.length + ")");
    });
    li.append(del);
    watchEl.append(li);
  });
  titleEl.textContent = "Посмотреть позже: " + watch.length;
};

const addToWatch = (f) => {
  if (watch.some((w) => w.id === f.id)) {
    console.log("Уже в списке: " + f.title);
    return;
  }
  watch.push(f);
  renderWatch();
  console.log("Добавлен: " + f.title + " (" + watch.length + ")");
};

const genreButtons = document.querySelectorAll(".filters button");
genreButtons.forEach((b) => {
  b.addEventListener("click", (event) => {
    genre = event.target.dataset.genre;
    genreButtons.forEach((x) => x.classList.toggle("on", x === event.target));
    renderFilms();
    console.log(genre + ": " + document.querySelectorAll(".card").length);
  });
});

renderFilms();
console.log(document.querySelectorAll(".card").length);
renderWatch();
console.log(titleEl.textContent);
