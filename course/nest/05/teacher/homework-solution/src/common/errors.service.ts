// Журнал неожиданных ошибок: готовый файл, НЕ трогаем
import { Injectable } from "@nestjs/common";

@Injectable()
export class ErrorsService {
  private list: string[] = [];
  add(line: string) { this.list.push(line); }
  all() { return this.list; }
}
