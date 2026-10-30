// Общий журнал событий: один на всё приложение
import { Injectable } from "@nestjs/common";

@Injectable()
export class LoggerService {
  private lines: string[] = [];
  log(line: string) { this.lines.push(line); }
  all() { return this.lines; }
}
