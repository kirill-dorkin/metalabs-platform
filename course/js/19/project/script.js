// Готово: элементы страницы
const movie = document.querySelector("#movie");
const answers = document.querySelector("#answers");
const tickets = document.querySelector("#tickets");
const score = document.querySelector("#score");
const restart = document.querySelector("#restart");

// Готово: вся страница заново из данных
const render = () => {
  renderMovie();
  renderTickets();
  renderAnswers();
  score.textContent = "Угадано: " + marks.filter((mark) => mark === "good").length;
};

// ▸ 1
let current = 0;

const renderMovie = () => {
  movie.textContent = questions[current].emoji;
};
renderMovie();
// ◂

// ▸ 2
let marks = [];

const renderTickets = () => {
  tickets.innerHTML = "";
  questions.forEach((q, index) => {
    const li = document.createElement("li");
    if (index < current) {
      li.textContent = q.answer;
      li.className = marks[index];
    }
    tickets.append(li);
  });
};
renderTickets();
// ◂

// ▸ 3
const choose = (option) => {
  const q = questions[current];
  marks.push(option === q.answer ? "good" : "bad");
  current++;
  render();
};
// ◂

// ▸ 4
const renderAnswers = () => {
  answers.innerHTML = "";
  questions[current].options.forEach((option) => {
    const btn = document.createElement("button");
    btn.textContent = option;
    btn.addEventListener("click", () => choose(option));
    answers.append(btn);
  });
};
renderAnswers();
// ◂

// ▸ 5
restart.addEventListener("click", () => {
  current = 0;
  marks = [];
  render();
});
// ◂
