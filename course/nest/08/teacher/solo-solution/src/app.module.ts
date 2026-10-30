import { Module } from "@nestjs/common";
import { LibraryModule } from "./library/library.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({ imports: [PrismaModule, LibraryModule] })
export class AppModule {}
