import { Injectable, NotFoundException } from "@nestjs/common";

export type Challenge = { id: number; title: string; points: number; done: boolean; playerId: number };

@Injectable()
export class ChallengesService {
  // сюда впишите своих друзей и свои челленджи
  private players = [
    { id: 1, name: "Тимур" },
    { id: 2, name: "Айдай" },
  ];
  private challenges: Challenge[] = [
    { id: 1, title: "День без телефона", points: 50, done: false, playerId: 1 },
    { id: 2, title: "Вставать в 6:00 три дня", points: 30, done: true, playerId: 1 },
    { id: 3, title: "Пробежать 5 км", points: 40, done: false, playerId: 2 },
    { id: 4, title: "Сварить плов самой", points: 20, done: true, playerId: 2 },
  ];

  // "points": сначала лёгкие, "-points": сначала трудные
  findAll(sort: string) {
    const sign = sort === "-points" ? -1 : 1;
    return [...this.challenges].sort((a, b) => sign * (a.points - b.points));
  }

  // записать новые данные в челлендж с этим номером
  save(id: number, data: Partial<Challenge>) {
    const challenge = this.challenges.find((c) => c.id === id);
    if (!challenge) throw new NotFoundException("Нет челленджа " + id);
    return Object.assign(challenge, data);
  }

  // челленджи одного игрока и его очки за выполненные
  score(playerId: number) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) throw new NotFoundException("Нет игрока " + playerId);
    const list = this.challenges.filter((c) => c.playerId === playerId);
    const points = list.reduce((sum, c) => (c.done ? sum + c.points : sum), 0);
    return { player: player.name, points, challenges: list };
  }
}
