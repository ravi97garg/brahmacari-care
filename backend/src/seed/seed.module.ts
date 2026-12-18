import { Controller, Module, Post, UseGuards } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeSchema } from '../schemas/devotee.schema';
import {
  HistoricalWeek,
  HistoricalWeekSchema,
} from '../schemas/historical-week.schema';
import { SeedService } from './seed.service';

@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Post('apr-oct-2026')
  @UseGuards(OptionalJwtAuthGuard)
  seedAprOct() {
    return this.seedService.seedAprToOct2026();
  }

  @Post('nov-2026')
  @UseGuards(OptionalJwtAuthGuard)
  seedNov() {
    return this.seedService.seedNov2026();
  }

  @Post('apr-nov-2026')
  @UseGuards(OptionalJwtAuthGuard)
  seedAprNov() {
    return this.seedService.seedAprToNov2026();
  }
}

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Devotee.name, schema: DevoteeSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: HistoricalWeek.name, schema: HistoricalWeekSchema },
    ]),
  ],
  controllers: [SeedController],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
