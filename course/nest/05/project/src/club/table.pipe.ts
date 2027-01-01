import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";

// номер стола из адреса: строка становится числом
@Injectable()
export class TablePipe implements PipeTransform {
  transform(value: string): number {
    const table = Number(value);
    // ▸ 4
    if (!Number.isInteger(table) || table < 1 || table > 5)
      throw new BadRequestException("Столов пять: от 1 до 5");
    // ◂
    return table;
  }
}
