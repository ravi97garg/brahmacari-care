import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeSchema } from '../schemas/devotee.schema';
import {
  LeaveApplication,
  LeaveApplicationSchema,
} from '../schemas/leave-application.schema';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LeaveApplication.name, schema: LeaveApplicationSchema },
      { name: Devotee.name, schema: DevoteeSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
    ]),
  ],
  controllers: [LeaveController],
  providers: [LeaveService],
  exports: [LeaveService],
})
export class LeaveModule {}
