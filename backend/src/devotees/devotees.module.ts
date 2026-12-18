import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeSchema } from '../schemas/devotee.schema';
import { DevoteesController } from './devotees.controller';
import { DevoteesService } from './devotees.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Devotee.name, schema: DevoteeSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
    ]),
  ],
  controllers: [DevoteesController],
  providers: [DevoteesService],
  exports: [DevoteesService, MongooseModule],
})
export class DevoteesModule {}
