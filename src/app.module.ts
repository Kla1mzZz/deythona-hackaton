import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { DaytonaModule } from "./daytona/daytona.module";
import { AuditController } from "./audit/audit.controller";
import { DaytonaService } from "./daytona/daytona.service";
import { ConfigModule } from "@nestjs/config";

@Module({
  imports: [DaytonaModule, ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController, AuditController],
  providers: [AppService, DaytonaService],
})
export class AppModule {}
