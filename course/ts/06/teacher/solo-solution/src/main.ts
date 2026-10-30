// TypeScript #6 · Самостоятельно · Форма заявки — решение
function $<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error("Нет элемента " + selector);
  return el;
}

const form = $<HTMLFormElement>("#signup");
console.log(form.id);

const nameInput = $<HTMLInputElement>("#name");
const ageInput = $<HTMLInputElement>("#age");
const agree = $<HTMLInputElement>("#agree");
const course = $<HTMLSelectElement>("#course");
const result = $<HTMLParagraphElement>("#result");
console.log(course.value);

type Course = "js" | "python" | "design";
type Signup = { name: string; age: number; course: Course; agree: boolean };

function readForm(): Signup {
  return {
    name: nameInput.value.trim(),
    age: ageInput.valueAsNumber,
    course: course.value as Course,
    agree: agree.checked,
  };
}
console.log(typeof readForm().age);

function validate(data: Signup): string[] {
  const errors: string[] = [];
  if (data.name.length < 2) errors.push("Имя слишком короткое");
  if (!(data.age >= 10 && data.age <= 99)) errors.push("Возраст 10–99");
  if (!data.agree) errors.push("Нужно согласие");
  return errors;
}
console.log(validate(readForm()).length);

form.addEventListener("submit", (e: SubmitEvent) => {
  e.preventDefault();
  const data = readForm();
  const errors = validate(data);
  result.textContent = errors.length ? errors.join("; ") : "Заявка: " + data.name + ", " + data.age + ", " + data.course;
  console.log(result.textContent);
});

course.addEventListener("change", () => {
  console.log("Курс: " + course.value);
});

nameInput.addEventListener("input", () => {
  console.log("Символов: " + nameInput.value.length);
});
