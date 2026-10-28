// TypeScript #1 · Самостоятельно · Профиль игрока — решение
const nick: string = "Shadow";
console.log(nick);

let level: number = 1;
level = level + 4;
console.log(level);

let isOnline: boolean = true;
console.log(isOnline);

function greet(name: string): string {
  return "Привет, " + name + "!";
}
console.log(greet(nick));

function levelUp(current: number, add = 1): number {
  return current + add;
}
console.log(levelUp(level));

function badge(nick: string, clan?: string): string {
  return clan ? "[" + clan + "] " + nick : nick;
}
console.log(badge(nick));
console.log(badge(nick, "KG"));

const scores: number[] = [10, 25, 15];
const total = scores.reduce((sum, s) => sum + s, 0);
console.log(total);
console.log(typeof total);
