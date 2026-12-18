import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type LeaveApplicationDocument = HydratedDocument<LeaveApplication>;

export const LEAVE_PURPOSES = [
  'Preaching Camp',
  'Festival',
  'Seminar/Course/Training',
  'Preaching Service',
  'Family Visit',
  'Medical / Sick',
  'Other',
] as const;

@Schema({ _id: false })
export class LeaveApprovals {
  @Prop({ default: false })
  sewaAuthority: boolean;

  @Prop({ default: false })
  ashramInCharge: boolean;

  @Prop({ default: false })
  vicePresident: boolean;

  @Prop({ default: false })
  templePresident: boolean;
}

export const LeaveApprovalsSchema =
  SchemaFactory.createForClass(LeaveApprovals);

@Schema({ timestamps: true })
export class LeaveApplication {
  @Prop({ type: Types.ObjectId, ref: 'Devotee', required: true, index: true })
  devoteeId: Types.ObjectId;

  @Prop({ trim: true, default: '' })
  departmentService: string;

  /** YYYY-MM-DD */
  @Prop({ required: true })
  applicationDate: string;

  /** 'O' = Out of Temple / Outstation, 'X' = Sick Leave */
  @Prop({ type: String, enum: ['O', 'X'], default: 'O', required: true })
  leaveType: 'O' | 'X';

  @Prop({ type: String, enum: [...LEAVE_PURPOSES], default: 'Preaching Camp' })
  purposeOfVisit: string;

  @Prop({ trim: true, default: '' })
  purposeOther: string;

  @Prop({ trim: true, default: '' })
  destination: string;

  /** YYYY-MM-DD */
  @Prop({ required: true })
  departureDate: string;

  @Prop({ trim: true, default: '' })
  departureTime: string;

  /** YYYY-MM-DD */
  @Prop({ required: true })
  expectedReturnDate: string;

  @Prop({ trim: true, default: '' })
  expectedReturnTime: string;

  /** Inclusive attendance date range (YYYY-MM-DD) auto-marked in DailyAttendance */
  @Prop({ required: true, index: true })
  markFromDate: string;

  @Prop({ required: true, index: true })
  markToDate: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Devotee' }], default: [] })
  accompanyingDevoteeIds: Types.ObjectId[];

  @Prop({ trim: true, default: '' })
  accompanyingDevoteesText: string;

  @Prop({ default: false })
  markAccompanying: boolean;

  @Prop({ trim: true, default: '' })
  additionalDetails: string;

  @Prop({ trim: true, default: '' })
  serviceArrangements: string;

  @Prop({ default: true })
  applicantConfirmed: boolean;

  @Prop({ type: LeaveApprovalsSchema, default: () => ({}) })
  approvals: LeaveApprovals;

  @Prop({
    type: String,
    enum: ['approved', 'pending', 'cancelled'],
    default: 'approved',
    index: true,
  })
  status: 'approved' | 'pending' | 'cancelled';

  @Prop({ trim: true, default: '' })
  createdBy: string;
}

export const LeaveApplicationSchema =
  SchemaFactory.createForClass(LeaveApplication);
LeaveApplicationSchema.index({ departureDate: -1, createdAt: -1 });
