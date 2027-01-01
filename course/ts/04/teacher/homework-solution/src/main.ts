// TypeScript #4 · Домашнее задание · Приют для животных: решение
interface Pet { id: number; name: string; kind: string; age: number; home: boolean }
const pets: Pet[] = [
  { id: 1, name: "Барсик", kind: "кот", age: 2, home: false },
  { id: 2, name: "Рекс", kind: "пёс", age: 5, home: false },
  { id: 3, name: "Муся", kind: "кошка", age: 1, home: true },
  { id: 4, name: "Тузик", kind: "пёс", age: 3, home: false },
];
const helpers = [
  { id: 1, name: "Айдай", city: "Бишкек" },
  { id: 2, name: "Эмир", city: "Ош" },
];

// Шаг 1
type PetLabel = (pet: Pet) => string;
const label: PetLabel = (p) => p.name + ", " + p.kind;
console.log(label(pets[0]));

// Шаг 2
function printAll(items: Pet[], text: PetLabel): void {
  items.forEach((p) => console.log(text(p)));
}
printAll(pets, label);

// Шаг 3
function names<T extends { name: string }>(items: T[]): string {
  return items.map((item) => item.name).join(", ");
}
console.log(names(pets));
console.log(names(helpers));

// Шаг 4
function without<T>(items: T[], test: (item: T) => boolean): T[] {
  return items.filter((item) => !test(item));
}
console.log(names(without(pets, (p) => p.home)));
console.log(names(without(helpers, (h) => h.city === "Ош")));

// Шаг 5
function report<T>(item: T, keys: (keyof T)[]): string {
  return keys.map((key) => item[key]).join(", ");
}
console.log(report(pets[0], ["name", "age"]));
console.log(report(helpers[0], ["city", "name"]));

// Шаг 6
type PetForm = Omit<Pet, "id" | "home">;
function addPet(list: Pet[], form: PetForm): Pet[] {
  return [...list, { ...form, id: list.length + 1, home: false }];
}
const more = addPet(pets, { name: "Пушок", kind: "кролик", age: 1 });
console.log(more[4].id, more[4].name, more[4].home);
console.log(pets.length);

// Шаг 7
function update<T extends { id: number }>(items: T[], id: number, changes: Partial<T>): T[] {
  return items.map((item) => (item.id === id ? { ...item, ...changes } : item));
}
const after = update(more, 1, { home: true });
console.log(after[0].home, more[0].home);
console.log(names(without(after, (p) => p.home)));

// БОНУС
function take<T>(items: T[], count: number): T[] {
  return items.slice(0, count);
}
console.log(take([10, 20, 30], 2).join(", "));
console.log(take(pets, 1)[0].name);

function myMap<T, R>(items: T[], fn: (item: T) => R): R[] {
  const out: R[] = [];
  for (const item of items) out.push(fn(item));
  return out;
}
console.log(myMap(pets, (p) => p.age).join(", "));
console.log(myMap([1, 2, 3], (n) => "#" + n).join(" "));

function removeById<T extends { id: number }>(items: T[], id: number): T[] {
  return items.filter((item) => item.id !== id);
}
console.log(names(removeById(pets, 2)));
console.log(names(removeById(helpers, 1)));

type PetCard = Pick<Pet, "name" | "age">;
function toCard(p: Pet): PetCard {
  return { name: p.name, age: p.age };
}
console.log(JSON.stringify(toCard(pets[3])));
console.log(update(pets, 99, { age: 1 }).every((p, i) => p === pets[i]));

// ОТВЕТЫ
// 1) any теряет тип и выключает проверки. <T> сохраняет тип аргумента: работают подсказки, опечатки видно.
// 2) Про T ничего не известно, поле name брать нельзя. extends обещает, что name есть, и не пропустит числа.
// 3) Partial делает все поля необязательными, Pick берёт только названные поля, Omit берёт все, кроме названных.
