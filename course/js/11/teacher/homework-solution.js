// JavaScript #11 · Домашнее задание · Профиль пользователя: решение
const user = {
  name: "Бекзат",
  age: 15,
  city: "Бишкек",
  hobbies: ["футбол", "шахматы"],
};
console.log(`${user.name}, ${user.age} лет`);

user.age += 1;
user.hobbies.push("код");
delete user.city;
console.log(user.age, user.hobbies.at(-1), "city" in user);

user.settings = { sound: true, dark: false };
function toggle(name) {
  user.settings[name] = !user.settings[name];
}
toggle("sound");
toggle("dark");
console.log(user.settings.sound, user.settings.dark);

user.address = { street: "Ленина", city: "Ош" };
function getCity(person) {
  return person.address?.city ?? "не указан";
}
console.log(getCity(user));
console.log(getCity({ name: "Эмир" }));

const friends = [
  { name: "Айдай", age: 15, online: true },
  { name: "Эмир", age: 17, online: false },
  { name: "Чынара", age: 16, online: true },
];
for (const friend of friends) {
  if (friend.online) console.log(`${friend.name}, ${friend.age}`);
}

const contacts = { phone: "0700 123 456", email: "", telegram: "@bek" };
let filled = 0;
for (const key in contacts) {
  if (contacts[key]) {
    console.log(key + ": " + contacts[key]);
    filled++;
  }
}
console.log(`Заполнено ${filled} из ${Object.keys(contacts).length}`);

// ОТВЕТЫ
// 1) Имя настройки лежит в переменной name. Запись user.settings.name искала бы ключ, который буквально называется «name».
// 2) TypeError: адреса у Эмира нет, person.address это undefined, а у undefined нет свойств. Код дальше не выполнится.
// 3) const запрещает положить в переменную другой объект, а свойства того же объекта менять можно.

// ── БОНУС ──
const messages = ["Эмир", "Айдай", "Чынара", "Айдай", "Айдай"];
const counts = {};
for (const name of messages) {
  counts[name] = (counts[name] ?? 0) + 1;
}
let top = messages[0];
for (const name in counts) {
  console.log(name + ": " + counts[name]);
  if (counts[name] > counts[top]) top = name;
}
console.log("Чаще всех: " + top);
