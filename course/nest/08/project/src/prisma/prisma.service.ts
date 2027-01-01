import { Global, Injectable, Module, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { GUESTS } from "../party/guests";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
    await this.invite();
    await this.printTables();
  }

  // гости из guests.ts: имя под этим номером уже есть, значит обновить, нет, значит добавить
  private async invite() {
    for (const [i, name] of GUESTS.entries())
      await this.guest.upsert({ where: { id: i + 1 }, update: { name }, create: { id: i + 1, name } });
  }

  // спрашиваем у самой базы, какие в ней таблицы и колонки
  private async printTables() {
    const rows = await this.$queryRaw<{ name: string; columns: string }[]>`
      SELECT t.name AS name, group_concat(c.name, ', ') AS columns
      FROM sqlite_master t, pragma_table_info(t.name) c
      WHERE t.type = 'table' AND t.name NOT LIKE 'sqlite_%'
      GROUP BY t.name`;
    for (const row of rows) console.log(`Таблица ${row.name}: ${row.columns}`);
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
