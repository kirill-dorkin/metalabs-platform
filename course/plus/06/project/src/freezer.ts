import { Injectable } from "@nestjs/common";

// Датчик в морозилке. Настоящий всегда показывает холод: жару для теста придётся подставить
@Injectable()
export class Freezer {
  temperature() {
    return -18;
  }
}
