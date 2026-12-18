import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SeedService } from './seed.service';

async function runSeed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const seedService = app.get(SeedService);
    const result = process.argv.includes('--nov')
      ? await seedService.seedNov2026()
      : await seedService.seedAprToNov2026();
    console.log('Seed result:', result);
  } finally {
    await app.close();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
