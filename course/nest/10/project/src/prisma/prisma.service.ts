import { Global, Injectable, Module, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { CAKE, TABLES } from "../hall/hall";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
    if ((await this.table.count()) === 0) await this.newEvening();
  }

  // новый вечер: брони убраны, столики и торты как в hall.ts. Тоже всё или ничего
  async newEvening() {
    await this.$transaction([
      this.booking.deleteMany(),
      this.table.deleteMany(),
      this.cake.deleteMany(),
      this.table.createMany({ data: TABLES.map((table, i) => ({ id: i + 1, ...table })) }),
      this.cake.create({ data: { id: 1, ...CAKE } }),
    ]);
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
