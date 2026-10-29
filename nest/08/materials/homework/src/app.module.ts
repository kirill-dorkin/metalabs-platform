import { Module } from "@nestjs/common";
import { KinoModule } from "./kino/kino.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({ imports: [PrismaModule, KinoModule] })
export class AppModule {}
