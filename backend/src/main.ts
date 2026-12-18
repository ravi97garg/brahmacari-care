import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { SeedService } from './seed/seed.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const configService = app.get(ConfigService);
  const corsOrigin = configService.get<string>('CORS_ORIGIN', '*');
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  });

  // Auto-seed April-October 2026 daily baseline only when database is empty
  if (configService.get<string>('AUTO_SEED', 'true') !== 'false') {
    const seedService = app.get(SeedService);
    await seedService.autoSeedIfEmpty();
  }

  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
  console.log(`Brahmachari Attendance API running on http://localhost:${port}/api`);
}

bootstrap();
