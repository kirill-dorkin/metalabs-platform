// Журнал одного запроса: кто и в каком порядке его обработал
import { Injectable } from "@nestjs/common";

@Injectable()
export class TraceService {
  private steps: string[] = [];
  private count = 0;
  start() { this.steps = []; return ++this.count; }
  add(step: string) { this.steps.push(step); }
  last() { return this.steps; }
}
