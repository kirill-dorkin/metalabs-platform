import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma.service";
import { ProductsModule } from "./products/products.module";

@Module({ imports: [PrismaModule, ProductsModule] })
export class AppModule {}
