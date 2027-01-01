import { Module } from "@nestjs/common";
import { ChallengesModule } from "./challenges/challenges.module";

@Module({ imports: [ChallengesModule] })
export class AppModule {}
