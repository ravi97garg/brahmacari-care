import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { NullableAttendanceStatus } from '../common/attendance.constants';

export type DailyAttendanceDocument = HydratedDocument<DailyAttendance>;

const STATUS_ENUM = ['P', 'L', 'A', 'O', 'X', null];

@Schema({ _id: false })
export class ProgramStatuses {
  @Prop({ type: String, enum: STATUS_ENUM, default: null })
  mangalaArti: NullableAttendanceStatus;

  @Prop({ type: String, enum: STATUS_ENUM, default: null })
  japa: NullableAttendanceStatus;

  @Prop({ type: String, enum: STATUS_ENUM, default: null })
  guruPuja: NullableAttendanceStatus;

  @Prop({ type: String, enum: STATUS_ENUM, default: null })
  sbClass: NullableAttendanceStatus;
}

export const ProgramStatusesSchema =
  SchemaFactory.createForClass(ProgramStatuses);

@Schema({ timestamps: true })
export class DailyAttendance {
  /** ISO calendar date YYYY-MM-DD */
  @Prop({ required: true, index: true })
  date: string;

  @Prop({ type: Types.ObjectId, ref: 'Devotee', required: true, index: true })
  devoteeId: Types.ObjectId;

  @Prop({ type: ProgramStatusesSchema, required: true, default: () => ({}) })
  programs: ProgramStatuses;

  @Prop({ trim: true, default: '' })
  remarks: string;

  @Prop({ trim: true, default: '' })
  markedBy: string;

  @Prop({
    type: Types.ObjectId,
    ref: 'LeaveApplication',
    default: null,
    index: true,
  })
  leaveApplicationId?: Types.ObjectId | null;
}

export const DailyAttendanceSchema =
  SchemaFactory.createForClass(DailyAttendance);
DailyAttendanceSchema.index({ date: 1, devoteeId: 1 }, { unique: true });
