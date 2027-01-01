// Кошелёк: пути внизу готовы, вы пишете класс WalletService по ТЗ (src/TASK.ts).
// Дошли до метода: замените строку throw new NotImplementedException своим кодом.
import {
  Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post,
} from "@nestjs/common";
import { NotImplementedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { ArrayMinSize, IsIn, IsInt, IsString, Min } from "class-validator";
import { PrismaService } from "../prisma/prisma.service";

export class TransferDto {
  @IsInt() fromId: number;
  @IsInt() toId: number;
  @IsInt() @Min(1) amount: number;
}
export class BillDto {
  @IsString() title: string;
  @IsInt() @Min(1) total: number;
  @IsInt() ownerId: number;
  @IsInt({ each: true }) @ArrayMinSize(1) friendIds: number[];
}
export class StatusDto {
  @IsIn(["new", "paid", "refunded", "cancelled"]) status: string;
}

// тип для tx: нужен, если вы передаёте tx в свой метод
type Tx = Prisma.TransactionClient;

@Injectable()
export class WalletService {
  // ШАГ 1: здесь constructor

  async wallets() {
    throw new NotImplementedException("Шаг 1");
  }

  async transfer(dto: TransferDto) {
    throw new NotImplementedException("Шаг 2");
  }

  async createBill(dto: BillDto) {
    throw new NotImplementedException("Шаг 4");
  }

  async setStatus(id: number, status: string) {
    throw new NotImplementedException("Шаг 5");
  }

  async bills(ownerId: number) {
    throw new NotImplementedException("Шаг 6");
  }

  // ── БОНУС (по желанию) ──

  async repeat(id: number) {
    throw new NotImplementedException("Бонус");
  }
}

// Пути: готово, НЕ трогаем
@Controller()
export class WalletController {
  constructor(private readonly service: WalletService) {}
  @Get("wallets") wallets() { return this.service.wallets(); }
  @Post("transfers") transfer(@Body() dto: TransferDto) { return this.service.transfer(dto); }
  @Post("bills") createBill(@Body() dto: BillDto) { return this.service.createBill(dto); }
  @Patch("bills/:id/status") setStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: StatusDto) { return this.service.setStatus(id, dto.status); }
  @Get("wallets/:id/bills") bills(@Param("id", ParseIntPipe) id: number) { return this.service.bills(id); }
  @Post("bills/:id/repeat") repeat(@Param("id", ParseIntPipe) id: number) { return this.service.repeat(id); }
}

@Module({ controllers: [WalletController], providers: [WalletService] })
export class WalletModule {}
