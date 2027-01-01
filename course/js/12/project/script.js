// Статистика команды. В файле team.js уже есть массив players
// и две готовые функции: putOnField(player) и giveCup(player)

// ▸ 1
players.forEach((player) => {
  putOnField(player);
});
// ◂

// ▸ 2
const numbers = players.map((player) => player.number);
const names = players.map((player) => player.name);
// ◂

// ▸ 3
const scorers = players.filter((player) => player.goals > 0);
// ◂

// ▸ 4
const total = players.reduce((sum, player) => sum + player.goals, 0);
// ◂

// ▸ 5
players
  .filter((player) => player.goals >= 5)
  .forEach((player) => giveCup(player));
// ◂
