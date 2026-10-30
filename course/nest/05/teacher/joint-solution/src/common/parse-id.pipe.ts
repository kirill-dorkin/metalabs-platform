// Свой pipe: id — целое число больше 0
import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { TraceService } from "./trace.service";

@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  constructor(private readonly trace: TraceService) {}
  transform(value: string): number {
    this.trace.add("pipe");
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1) throw new BadRequestException("id: положительное число");
    return id;
  }
}
