import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma.service";
import { TasksModule } from "./tasks/tasks.module";

@Module({ imports: [PrismaModule, TasksModule] })
export class AppModule {}
