// Пользователи — заготовка. Пишем по ТЗ (src/TASK.ts).
import { Injectable, NotImplementedException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(email: string, name: string, password: string): Promise<unknown> { throw new NotImplementedException("Шаг 2"); }
  async findOne(id: number): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async verify(email: string, password: string): Promise<unknown> { throw new NotImplementedException("Шаг 4"); }
  async changePassword(id: number, oldPassword: string, newPassword: string): Promise<void> { throw new NotImplementedException("Шаг 5"); }
}
