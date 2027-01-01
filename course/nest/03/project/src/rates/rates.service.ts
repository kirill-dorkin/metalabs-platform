import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

export type Rate = { code: string; name: string; rate: number };

@Injectable()
export class RatesService {
  // учебные курсы: сколько сомов дают за одну единицу валюты
  private rates: Rate[] = [
    { code: "USD", name: "Доллар", rate: 87.5 },
    { code: "EUR", name: "Евро", rate: 99 },
    { code: "RUB", name: "Рубль", rate: 1.1 },
    { code: "KZT", name: "Тенге", rate: 0.17 },
  ];

  findAll() {
    return this.rates;
  }

  findOne(code: string) {
    const found = this.rates.find((r) => r.code === code);
    if (!found) throw new NotFoundException("Не меняем валюту " + code);
    return found;
  }

  // сколько сомов дадут за amount
  toSom(code: string, amount: number) {
    if (amount <= 0) throw new BadRequestException("Сколько меняем? Нужно число больше нуля");
    return Math.round(this.findOne(code).rate * amount);
  }

  change(code: string, rate: number) {
    if (!(rate > 0)) throw new BadRequestException("Курс должен быть больше нуля");
    const found = this.findOne(code);
    found.rate = rate;
    return found;
  }
}
