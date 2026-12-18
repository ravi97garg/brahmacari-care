import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeSchema } from '../schemas/devotee.schema';
import {
  HistoricalWeek,
  HistoricalWeekSchema,
} from '../schemas/historical-week.schema';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Devotee.name, schema: DevoteeSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: HistoricalWeek.name, schema: HistoricalWeekSchema },
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
