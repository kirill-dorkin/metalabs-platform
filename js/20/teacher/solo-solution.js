// JavaScript #20 · Самостоятельно · Профиль игрока — решение
const player = {
  nick: "Shadow",
  level: 12,
  stats: { hp: 80, mana: 40 },
  items: ["меч", "щит", "зелье"],
};

const { nick, level } = player;
console.log(nick, level);

const { hp, mana } = player.stats;
console.log(hp, mana);

const { guild = "без гильдии" } = player;
console.log(guild);

const [weapon, ...bag] = player.items;
console.log(weapon, bag.join(", "));

const { nick: playerName } = player;
console.log(playerName);

function info({ nick, level }) {
  return nick + " [" + level + "]";
}
console.log(info(player));

let left = "меч";
let right = "щит";
[left, right] = [right, left];
console.log(left, right);

function totalDamage(...hits) {
  return hits.reduce((s, h) => s + h, 0);
}
console.log(totalDamage(10, 25, 15));
