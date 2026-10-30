import { Module } from "@nestjs/common";
import { CatalogModule } from "./catalog/catalog.module";
import { PrismaModule } from "./prisma/prisma.service";

@Module({ imports: [PrismaModule, CatalogModule] })
export class AppModule {}
