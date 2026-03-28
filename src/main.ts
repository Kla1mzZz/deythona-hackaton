import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = new DocumentBuilder()
    .setTitle("AI Code Guard API")
    .setDescription("API для управления песочницами Daytona и аудита кода")
    .setVersion("1.0")
    .addTag("Audit") // Группировка эндпоинтов
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api-dock", app, document);
  app.enableCors({
    origin: "http://localhost:3000", // СТРОГО без слэша в конце!
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
    credentials: true,
    allowedHeaders: "Content-Type, Accept, Authorization",
  });
  await app.listen(process.env.PORT ?? 5555);
  console.log(`Swagger documentation: ${await app.getUrl()}/api-dock`);
}
bootstrap();
