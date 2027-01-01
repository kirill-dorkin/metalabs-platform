// "ORD-2" → 2
import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";

@Injectable()
export class OrderNumberPipe implements PipeTransform {
  transform(value: string): number {
    const id = Number(value.slice(4));
    if (!value.startsWith("ORD-") || !Number.isInteger(id) || id < 1)
      throw new BadRequestException("Номер заказа пишут так: ORD-2");
    return id;
  }
}
