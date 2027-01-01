import { Global, Injectable, Module, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { WINDOWS } from "../ship/ship";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  // сервер запустили: новый рейс, корабль пустой
  async onModuleInit() {
    await this.$connect();
    await this.$transaction([
      this.window.deleteMany(),
      this.passenger.deleteMany(),
      this.window.createMany({ data: Array.from({ length: WINDOWS }, (_, i) => ({ id: i + 1 })) }),
    ]);
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
