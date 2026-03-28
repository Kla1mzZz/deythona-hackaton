import {
  Controller,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Get,
  Sse,
  Query,
  MessageEvent,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiParam, ApiBody } from "@nestjs/swagger";

import { DaytonaService } from "src/daytona/daytona.service";
import { Observable } from "rxjs";

@ApiTags("Audit") // Группирует методы в интерфейсе Swagger
@Controller("audit")
export class AuditController {
  constructor(private readonly daytonaService: DaytonaService) {}

  @Post()
  @ApiOperation({
    summary: "Создать новую песочницу",
    description: "Клонирует репозиторий в изолированную среду Daytona",
  })
  @ApiBody({
    schema: { example: { repoUrl: "https://github.com/nestjs/nest" } },
  })
  async create(@Body("repoUrl") repoUrl: string) {
    const workspaceId = await this.daytonaService.createSandbox(repoUrl);
    return {
      message: "Sandbox creation initiated",
      workspaceId,
    };
  }

  @Post(":workspaceId/execute")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Выполнить команду",
    description: "Запускает bash-команду внутри указанной песочницы",
  })
  @ApiParam({ name: "workspaceId", description: "ID активной песочницы" })
  @ApiBody({ schema: { example: { cmd: "npm install" } } })
  async executeCommand(
    @Param("workspaceId") workspaceId: string,
    @Body("cmd") cmd: string,
  ) {
    if (!cmd) return { error: "Command is required" };
    const result = await this.daytonaService.executeCommand(workspaceId, cmd);
    return { workspaceId, command: cmd, output: result };
  }

  @Get(":workspaceId/files")
  @ApiOperation({
    summary: "Список файлов",
    description: "Возвращает структуру файлов в проекте",
  })
  async listFiles(@Param("workspaceId") workspaceId: string) {
    const files = await this.daytonaService.getFilesList(workspaceId);
    return { workspaceId, totalFiles: files.length, files };
  }

  @Post(":workspaceId/read-file")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Прочитать файл(ы)",
    description: "Принимает путь к файлу или массив путей",
  })
  @ApiBody({ schema: { example: { path: ["package.json", "src/main.ts"] } } })
  async readFile(
    @Param("workspaceId") workspaceId: string,
    @Body("path") filePath: string | string[],
  ) {
    const pathsArray = Array.isArray(filePath) ? filePath : [filePath];
    const content = await this.daytonaService.getFileContent(
      workspaceId,
      pathsArray,
    );
    return { workspaceId, path: pathsArray, content };
  }

  // @Sse("stream/:workspaceId")
  // async streamLogs(
  //   @Param("workspaceId") workspaceId: string,
  //   @Query("command") command: string,
  // ): Promise<Observable<MessageEvent>> {
  //   // Вызов вашего метода сервиса, который возвращает Observable
  //   return this.daytonaService.streamCommandLogs(workspaceId, command);
  // }
  @Sse("stream/:workspaceId")
  async streamLogs(
    @Param("workspaceId") workspaceId: string,
    @Query("command") command: string,
  ): Promise<Observable<MessageEvent>> {
    // Вызываем сервис, который возвращает Observable логов
    return this.daytonaService.streamCommandLogs(workspaceId, command);
  }
}
