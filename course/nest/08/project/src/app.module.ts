import { Module } from "@nestjs/common";
import { DjController } from "./dj/dj.controller";
import { PartyController } from "./party/party.controller";
import { PartyService } from "./party/party.service";
import { PrismaModule } from "./prisma/prisma.service";

@Module({
  imports: [PrismaModule],
  controllers: [DjController, PartyController],
  providers: [PartyService],
})
export class AppModule {}
