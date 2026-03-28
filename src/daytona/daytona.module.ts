import { Module } from "@nestjs/common";
import { DaytonaService } from "./daytona.service";
import { DaytonaController } from "./daytona.controller";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [ConfigModule],
  providers: [DaytonaService],
  controllers: [DaytonaController],
})
export class DaytonaModule {}
