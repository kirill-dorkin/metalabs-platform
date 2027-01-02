import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Clock } from "./clock";

@Injectable()
export class VotesService {
  private names = [
    { name: "Барсик", votes: 0 },
    { name: "Плов", votes: 0 },
    { name: "Айран", votes: 0 },
  ];

  constructor(private clock: Clock) {}

  // голосуют до 18 часов, в 18 уже закрыто
  vote(name: string) {
    const cat = this.names.find((one) => one.name === name);
    if (!cat) throw new NotFoundException("Такого имени в списке нет");
    if (this.clock.hour() >= 18) throw new ForbiddenException("Голосование закрыто");
    cat.votes += 1;
    return cat;
  }

  winner() {
    return [...this.names].sort((a, b) => b.votes - a.votes)[0];
  }
}
