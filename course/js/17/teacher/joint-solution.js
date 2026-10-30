// JavaScript #17 · Вместе · Запись на урок — решение
const form = document.querySelector("#signup");
const nameInput = document.querySelector("#name");
const ageInput = document.querySelector("#age");
const courseSelect = document.querySelector("#course");
const agreeBox = document.querySelector("#agree");
const nameError = document.querySelector("#nameError");
const ageError = document.querySelector("#ageError");
const agreeError = document.querySelector("#agreeError");
const result = document.querySelector("#result");
console.log(form.id);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  console.log("Отправка без перезагрузки");

  const name = nameInput.value.trim();
  const age = Number(ageInput.value);
  const course = courseSelect.value;
  const agree = agreeBox.checked;

  if (name === "") {
    nameError.textContent = "Введите имя";
    nameInput.classList.add("error");
    console.log("Ошибка: имя");
    return;
  }
  if (age < 7 || age > 99) {
    ageError.textContent = "Возраст от 7 до 99";
    console.log("Ошибка: возраст");
    return;
  }
  if (!agree) {
    agreeError.textContent = "Нужно согласие";
    console.log("Ошибка: нужно согласие");
    return;
  }

  console.log(name + " · " + age + " · " + course + " · " + agree);
  nameError.textContent = "";
  ageError.textContent = "";
  agreeError.textContent = "";
  result.textContent = name + ", ждём вас на пробном уроке!";
  form.reset();
});

nameInput.addEventListener("input", () => {
  if (nameInput.value.trim() !== "") {
    nameInput.classList.remove("error");
    nameError.textContent = "";
  }
});
