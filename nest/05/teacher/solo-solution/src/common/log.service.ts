// Журнал запросов
import { Injectable } from "@nestjs/common";

@Injectable()
export class LogService {
  private lines: string[] = [];
  add(line: string) { this.lines.push(line); }
  all() { return this.lines; }
}
