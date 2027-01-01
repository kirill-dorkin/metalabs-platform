// Читатели: заготовка. Пишем по ТЗ (src/TASK.ts).
import { Injectable, NotImplementedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class ReadersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(card: string, name: string, pin: string): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async findOne(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async verify(card: string, pin: string): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async changePin(id: number, oldPin: string, newPin: string): Promise<void> { throw new NotImplementedException("Шаг 5"); }
}
