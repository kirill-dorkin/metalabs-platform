// JavaScript #11 · Домашнее задание · Профиль пользователя — решение
const user = { name: "Бекзат", age: 15, city: "Бишкек", hobbies: ["футбол", "шахматы"] };
console.log(`${user.name}, ${user.age}`);

user.age = 16;
user.email = "bek@mail.kg";
console.log(user.age, user.email);

user.hobbies.push("код");
console.log(user.hobbies.join(", "));

delete user.city;
console.log("city" in user);

user.address = { street: "Ибраимова", house: 12 };
console.log(`${user.address.street}, ${user.address.house}`);

console.log(user.phone?.mobile);

console.log(Object.keys(user).length);

const friends = [
  { name: "Айдай", age: 15 },
  { name: "Эмир", age: 17 },
  { name: "Чынара", age: 16 },
];
let older = 0;
let oldest = friends[0];
for (const f of friends) {
  if (f.age > 15) older++;
  if (f.age > oldest.age) oldest = f;
}
console.log(older, oldest.name);

for (const key in user.address) {
  console.log(key + ": " + user.address[key]);
}

// ОТВЕТЫ
// 1) Когда ключ лежит в переменной или в имени есть пробел/дефис.
// 2) undefined. user.phone.mobile упадёт с TypeError, потому что у undefined нет свойств; спасает ?.
// 3) const запрещает заменить переменную целиком, а свойства объекта менять можно.
