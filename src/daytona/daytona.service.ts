import { Injectable, Logger, OnModuleInit, MessageEvent } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Daytona } from "@daytonaio/sdk";
import { Observable, Subject } from "rxjs";

@Injectable()
export class DaytonaService implements OnModuleInit {
  private readonly logger = new Logger(DaytonaService.name);
  private daytona: Daytona;

  // Инжектируем ConfigService для безопасной работы с переменными окружения
  constructor(private readonly configService: ConfigService) {}

  // Инициализируем SDK один раз при старте модуля
  onModuleInit() {
    const apiKey = this.configService.get<string>("DAYTONA_API_KEY");

    if (!apiKey) {
      throw new Error(
        "DAYTONA_API_KEY is not defined in environment variables",
      );
    }

    this.daytona = new Daytona({ apiKey });
  }

  async createSandbox(repoUrl: string): Promise<string> {
    try {
      // Создаем инстанс песочницы
      const sandbox = await this.daytona.create({
        language: "typescript",
      });

      // Клонируем репозиторий внутрь песочницы
      await sandbox.git.clone(repoUrl, "workspace/repo");

      this.logger.log(`Sandbox successfully created with ID: ${sandbox.id}`);
      return sandbox.id;
    } catch (error) {
      this.logger.error(`Failed to create sandbox: ${error.message}`);
      throw error; // Лучше пробрасывать ошибку дальше, чтобы контроллер мог вернуть 500
    }
  }

  async executeCommand(workspaceId: string, cmd: string): Promise<string> {
    try {
      // Получаем экземпляр песочницы по её ID
      const sandbox = await this.daytona.get(workspaceId);

      // Выполняем команду внутри песочницы через API процесса
      const response = await sandbox.process.executeCommand(cmd);

      // Возвращаем результат выполнения (в SDK результат обычно лежит в поле result)
      return response.result;
    } catch (error) {
      this.logger.error(
        `Execution failed in sandbox ${workspaceId}: ${error.message}`,
      );
      return `Error: ${error.message}`;
    }
  }

  async getFilesList(workspaceId: string): Promise<string[]> {
    try {
      // Команда find: ищем файлы, игнорируем .git и node_modules, ограничение по глубине 4
      const command =
        'find . -maxdepth 4 -not -path "*/.*" -not -path "*node_modules*" -type f';
      const output = await this.executeCommand(workspaceId, command);

      // Превращаем строку вывода в массив путей, убирая лишние пробелы
      return output
        .split("\n")
        .map((path) => path.trim())
        .filter((path) => path.length > 0);
    } catch (error) {
      this.logger.error(`Failed to get file list: ${error.message}`);
      return [];
    }
  }

  // async getFileContent(workspaceId: string, filePath: string): Promise<string> {
  //   try {
  //     this.logger.log(`Reading file: ${filePath} in workspace: ${workspaceId}`);

  //     // Используем cat для вывода содержимого файла
  //     // Добавляем кавычки вокруг пути на случай пробелов в названии
  //     const command = `cat "${filePath}"`;
  //     const content = await this.executeCommand(workspaceId, command);

  //     return content;
  //   } catch (error) {
  //     this.logger.error(`Failed to read file ${filePath}: ${error.message}`);
  //     return `Error: Could not read file at ${filePath}`;
  //   }
  // }
  async getFileContent(
    workspaceId: string,
    filePaths: string[],
  ): Promise<string> {
    try {
      this.logger.log(
        `Reading files: ${filePaths.join(", ")} in workspace: ${workspaceId}`,
      );

      // Оборачиваем КАЖДЫЙ путь в кавычки и соединяем их пробелом
      const formattedPaths = filePaths.map((p) => `"${p}"`).join(" ");

      // Формируем правильную команду: cat "./file1" "./file2"
      const command = `cat ${formattedPaths}`;

      const content = await this.executeCommand(workspaceId, command);

      return content;
    } catch (error) {
      this.logger.error(`Failed to read files: ${error.message}`);
      return `Error: Could not read files. Detail: ${error.message}`;
    }
  }

  // async streamCommandLogs(
  //   workspaceId: string,
  //   commandStr: string,
  // ): Promise<Observable<MessageEvent>> {
  //   const subject = new Subject<MessageEvent>();

  //   // В реальности здесь лучше получать существующий воркспейс, а не создавать новый
  //   // Но следуем вашему примеру:
  //   const sandbox = await this.daytona.get(workspaceId);
  //   await sandbox.start();
  //   const sessionId = `exec-${Date.now()}`;

  //   await sandbox.process.createSession(sessionId);

  //   const command = await sandbox.process.executeSessionCommand(sessionId, {
  //     command: commandStr,
  //     runAsync: true,
  //   });

  //   // Запускаем процесс получения логов
  //   const logsTask = sandbox.process.getSessionCommandLogs(
  //     sessionId,
  //     command.cmdId!,
  //     (stdout) => {
  //       subject.next({ data: { type: "stdout", message: stdout } });
  //     },
  //     (stderr) => {
  //       subject.next({ data: { type: "stderr", message: stderr } });
  //     },
  //   );

  //   // Когда логи закончатся, закрываем поток и удаляем sandbox (если нужно)
  //   logsTask
  //     .then(async () => {
  //       subject.next({
  //         data: { type: "system", message: "Execution completed" },
  //       });
  //       subject.complete();
  //       // await sandbox.delete(); // Осторожно с удалением, если воркспейс общий
  //     })
  //     .catch((err) => {
  //       subject.error(err);
  //     });

  //   return subject.asObservable();
  // }

  async streamCommandLogs(
    workspaceId: string,
    commandStr: string,
  ): Promise<Observable<MessageEvent>> {
    const subject = new Subject<MessageEvent>();

    try {
      // 1. Получаем существующую песочницу
      const sandbox = await this.daytona.get(workspaceId);

      // 2. ОБЯЗАТЕЛЬНО: Ждем, пока песочница перейдет в состояние Running [1]
      // Ошибка 400 часто случается, если пытаться создать сессию в "выключенной" песочнице
      await sandbox.start();

      const sessionId = `audit-${Date.now()}`;

      // 3. Создаем сессию выполнения
      await sandbox.process.createSession(sessionId);

      // 4. Запускаем команду
      const command = await sandbox.process.executeSessionCommand(sessionId, {
        command: commandStr,
        runAsync: true,
      });

      if (!command.cmdId) {
        throw new Error("Не удалось получить ID команды");
      }

      // 5. Подключаем стриминг логов (Log Streaming) [2, 3]
      const logsTask = sandbox.process.getSessionCommandLogs(
        sessionId,
        command.cmdId,
        (stdout) => {
          subject.next({ data: { type: "stdout", message: stdout } });
        },
        (stderr) => {
          subject.next({ data: { type: "stderr", message: stderr } });
        },
      );

      logsTask
        .then(() => {
          subject.next({
            data: { type: "system", message: "Execution completed" },
          });
          subject.complete();
        })
        .catch((err) => {
          this.logger.error(`Ошибка при получении логов: ${err.message}`);
          subject.error(err);
        });
    } catch (error) {
      this.logger.error(`Ошибка Daytona API (400/401): ${error.message}`);
      // Отправляем ошибку клиенту через поток
      subject.next({ data: { type: "error", message: error.message } });
      subject.complete();
    }

    return subject.asObservable();
  }
}
