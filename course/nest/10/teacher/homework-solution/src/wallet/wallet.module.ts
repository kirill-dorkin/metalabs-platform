// Кошелёк друзей: переводы и общие счета в базе.
import {
  Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post,
} from "@nestjs/common";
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

// куда можно перевести счёт из каждого статуса
const NEXT: Record<string, string[]> = {
  new: ["paid", "cancelled"],
  paid: ["refunded"],
  refunded: [],
  cancelled: [],
};

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async wallets() {
    return this.prisma.wallet.findMany({ orderBy: { id: "asc" } });
  }

  async transfer(dto: TransferDto) {
    const { fromId, toId, amount } = dto;
    return this.prisma.$transaction(async (tx) => {
      await this.move(tx, fromId, toId, amount);
      return tx.transfer.create({ data: { fromId, toId, amount } });
    });
  }

  // деньги из кошелька в кошелёк; хватает ли денег, проверяет сам запрос
  private async move(tx: Tx, fromId: number, toId: number, amount: number) {
    const from = await this.find(tx, fromId);
    await this.find(tx, toId);
    const { count } = await tx.wallet.updateMany({
      where: { id: fromId, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });
    if (count === 0) throw new ConflictException(`Не хватает денег: ${from.name}, есть ${from.balance}`);
    await tx.wallet.update({ where: { id: toId }, data: { balance: { increment: amount } } });
  }

  private async find(tx: Tx, id: number) {
    const wallet = await tx.wallet.findUnique({ where: { id } });
    if (!wallet) throw new NotFoundException("Нет кошелька " + id);
    return wallet;
  }

  async createBill(dto: BillDto) {
    const { title, total, ownerId, friendIds } = dto;
    const amount = Math.ceil(total / friendIds.length);
    const shares = friendIds.map((walletId) => ({ walletId, amount }));
    return this.prisma.bill.create({
      data: { title, ownerId, total: amount * friendIds.length, shares: { create: shares } },
      include: { shares: true },
    });
  }

  // статус и деньги меняются вместе
  async setStatus(id: number, status: string) {
    return this.prisma.$transaction(async (tx) => {
      const bill = await tx.bill.findUnique({ where: { id }, include: { shares: true } });
      if (!bill) throw new NotFoundException("Нет счёта " + id);
      if (!NEXT[bill.status].includes(status)) throw new ConflictException(`Нельзя: ${bill.status} → ${status}`);
      for (const { walletId, amount } of bill.shares) {
        if (status === "paid") await this.move(tx, walletId, bill.ownerId, amount);
        if (status === "refunded") await this.move(tx, bill.ownerId, walletId, amount);
      }
      return tx.bill.update({ where: { id }, data: { status } });
    });
  }

  async bills(ownerId: number) {
    const bills = await this.prisma.bill.findMany({
      where: { ownerId },
      orderBy: { id: "desc" },
      include: { shares: { include: { wallet: true }, orderBy: { id: "asc" } } },
    });
    return bills.map(({ id, title, status, shares }) => ({
      id, title, status,
      people: shares.map((s) => ({ name: s.wallet.name, amount: s.amount })),
    }));
  }

  // ── БОНУС ──

  async repeat(id: number) {
    const bill = await this.prisma.bill.findUnique({ where: { id }, include: { shares: true } });
    if (!bill) throw new NotFoundException("Нет счёта " + id);
    const { title, total, ownerId } = bill;
    const shares = bill.shares.map(({ walletId, amount }) => ({ walletId, amount }));
    return this.prisma.bill.create({
      data: { title, total, ownerId, shares: { create: shares } },
      include: { shares: true },
    });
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
