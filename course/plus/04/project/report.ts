// Отчёт Vitest без времени и даты: один и тот же код всегда печатает одно и то же
import { DefaultReporter } from "vitest/node";

export class Report extends DefaultReporter {
  renderSucceed = true; // показывать и те тесты, что прошли

  log(...parts: unknown[]) {
    const line = parts.join(" ");
    if (!/Start at|Duration/.test(line)) super.log(line.replace(/ \d+(\S*?)ms/, "$1"));
  }
}
