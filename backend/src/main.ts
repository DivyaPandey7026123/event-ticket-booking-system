
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable request validation globally
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable frontend communication
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);

  console.log(`Server running on http://localhost:${process.env.PORT ?? 3000}`);
}

bootstrap();
