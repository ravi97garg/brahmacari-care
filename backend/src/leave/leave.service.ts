import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { computeLeavePolicyReport } from '../attendance/highlights.helper';
import { shiftDateStr } from '../common/recent-score.helper';
import {
  DailyAttendance,
  DailyAttendanceDocument,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeDocument } from '../schemas/devotee.schema';
import {
  LeaveApplication,
  LeaveApplicationDocument,
} from '../schemas/leave-application.schema';
import {
  CreateLeaveApplicationDto,
  UpdateLeaveApplicationDto,
} from './leave.dto';

function enumerateDates(from: string, to: string): string[] {
  const dates: string[] = [];
  let cursor = from;
  while (cursor <= to && dates.length < 95) {
    dates.push(cursor);
    cursor = shiftDateStr(cursor, 1);
  }
  return dates;
}

@Injectable()
export class LeaveService {
  constructor(
    @InjectModel(LeaveApplication.name)
    private readonly leaveModel: Model<LeaveApplicationDocument>,
    @InjectModel(Devotee.name)
    private readonly devoteeModel: Model<DevoteeDocument>,
    @InjectModel(DailyAttendance.name)
    private readonly dailyModel: Model<DailyAttendanceDocument>,
  ) {}

  private resolveMarkRange(params: {
    departureDate: string;
    departureTime?: string;
    expectedReturnDate: string;
    expectedReturnTime?: string;
    markFromDate?: string;
    markToDate?: string;
  }) {
    let from = params.markFromDate;
    let to = params.markToDate;

    if (!from) {
      from =
        params.departureTime && params.departureTime >= '09:00'
          ? shiftDateStr(params.departureDate, 1)
          : params.departureDate;
    }

    if (!to) {
      to =
        params.expectedReturnTime && params.expectedReturnTime < '04:00'
          ? shiftDateStr(params.expectedReturnDate, -1)
          : params.expectedReturnDate;
    }

    if (from > to) {
      from = params.departureDate;
      to = params.expectedReturnDate;
    }

    if (from > to) {
      throw new BadRequestException(
        'Expected return date must be on or after departure date.',
      );
    }

    return { markFromDate: from, markToDate: to };
  }

  private async syncAttendanceForLeave(
    app: LeaveApplicationDocument,
    username: string,
  ) {
    // Revert any attendance cells previously created by this application
    await this.dailyModel.deleteMany({ leaveApplicationId: app._id });

    if (app.status !== 'approved') {
      return { daysMarked: 0 };
    }

    const dates = enumerateDates(app.markFromDate, app.markToDate);
    if (!dates.length) return { daysMarked: 0 };

    const targetDevIds = [
      app.devoteeId,
      ...(app.markAccompanying ? app.accompanyingDevoteeIds : []),
    ];
    const uniqueDevIds = Array.from(
      new Map(targetDevIds.map((id) => [String(id), id])).values(),
    );

    const purposeLabel =
      app.purposeOfVisit === 'Other' && app.purposeOther
        ? app.purposeOther
        : app.purposeOfVisit;
    const remarks =
      app.leaveType === 'X'
        ? `Sick (X): ${purposeLabel}${app.destination ? ` · ${app.destination}` : ''}`
        : `Outstation (O): ${purposeLabel}${app.destination ? ` · ${app.destination}` : ''}`;

    const ops: any[] = [];
    for (const devoteeId of uniqueDevIds) {
      for (const date of dates) {
        ops.push({
          updateOne: {
            filter: { date, devoteeId },
            update: {
              $set: {
                programs: {
                  mangalaArti: app.leaveType,
                  japa: app.leaveType,
                  guruPuja: app.leaveType,
                  sbClass: app.leaveType,
                },
                remarks,
                markedBy: username || 'leave-application',
                leaveApplicationId: app._id,
              },
            },
            upsert: true,
          },
        });
      }
    }

    if (ops.length > 0) {
      await this.dailyModel.bulkWrite(ops);
    }

    return { daysMarked: dates.length * uniqueDevIds.length };
  }

  async findAll(params?: {
    devoteeId?: string;
    leaveType?: string;
    status?: string;
  }) {
    const filter: Record<string, any> = {};
    if (params?.devoteeId) {
      filter.devoteeId = new Types.ObjectId(params.devoteeId);
    }
    if (params?.leaveType === 'O' || params?.leaveType === 'X') {
      filter.leaveType = params.leaveType;
    }
    if (params?.status) {
      filter.status = params.status;
    }

    const apps = await this.leaveModel
      .find(filter)
      .sort({ departureDate: -1, createdAt: -1 })
      .populate('devoteeId', 'name serialNumber exemptFromOutPolicy')
      .populate('accompanyingDevoteeIds', 'name')
      .lean();

    return apps.map((a: any) => ({
      id: String(a._id),
      devoteeId: String(a.devoteeId?._id ?? a.devoteeId),
      devoteeName: a.devoteeId?.name ?? 'Unknown',
      exemptFromOutPolicy: Boolean(a.devoteeId?.exemptFromOutPolicy),
      departmentService: a.departmentService ?? '',
      applicationDate: a.applicationDate,
      leaveType: a.leaveType,
      purposeOfVisit: a.purposeOfVisit,
      purposeOther: a.purposeOther ?? '',
      destination: a.destination ?? '',
      departureDate: a.departureDate,
      departureTime: a.departureTime ?? '',
      expectedReturnDate: a.expectedReturnDate,
      expectedReturnTime: a.expectedReturnTime ?? '',
      markFromDate: a.markFromDate,
      markToDate: a.markToDate,
      accompanyingDevotees: (a.accompanyingDevoteeIds ?? []).map((d: any) => ({
        id: String(d._id ?? d),
        name: d.name ?? '',
      })),
      accompanyingDevoteesText: a.accompanyingDevoteesText ?? '',
      markAccompanying: Boolean(a.markAccompanying),
      additionalDetails: a.additionalDetails ?? '',
      serviceArrangements: a.serviceArrangements ?? '',
      applicantConfirmed: Boolean(a.applicantConfirmed),
      approvals: a.approvals ?? {},
      status: a.status,
      createdBy: a.createdBy ?? '',
      createdAt: a.createdAt,
    }));
  }

  async create(dto: CreateLeaveApplicationDto, username = 'admin') {
    const devObjId = new Types.ObjectId(dto.devoteeId);
    const dev = await this.devoteeModel.exists({ _id: devObjId });
    if (!dev) {
      throw new NotFoundException('Applicant devotee not found');
    }

    const { markFromDate, markToDate } = this.resolveMarkRange(dto);
    const accIds = (dto.accompanyingDevoteeIds ?? []).map(
      (id) => new Types.ObjectId(id),
    );

    const created = await this.leaveModel.create({
      devoteeId: devObjId,
      departmentService: dto.departmentService?.trim() ?? '',
      applicationDate: dto.applicationDate,
      leaveType: dto.leaveType,
      purposeOfVisit: dto.purposeOfVisit,
      purposeOther: dto.purposeOther?.trim() ?? '',
      destination: dto.destination?.trim() ?? '',
      departureDate: dto.departureDate,
      departureTime: dto.departureTime?.trim() ?? '',
      expectedReturnDate: dto.expectedReturnDate,
      expectedReturnTime: dto.expectedReturnTime?.trim() ?? '',
      markFromDate,
      markToDate,
      accompanyingDevoteeIds: accIds,
      accompanyingDevoteesText: dto.accompanyingDevoteesText?.trim() ?? '',
      markAccompanying: Boolean(dto.markAccompanying),
      additionalDetails: dto.additionalDetails?.trim() ?? '',
      serviceArrangements: dto.serviceArrangements?.trim() ?? '',
      applicantConfirmed: dto.applicantConfirmed ?? true,
      approvals: {
        sewaAuthority: dto.approvals?.sewaAuthority ?? false,
        ashramInCharge: dto.approvals?.ashramInCharge ?? false,
        vicePresident: dto.approvals?.vicePresident ?? false,
        templePresident: dto.approvals?.templePresident ?? false,
      },
      status: dto.status ?? 'approved',
      createdBy: username,
    });

    const sync = await this.syncAttendanceForLeave(created, username);
    const list = await this.findAll();
    const record = list.find((item) => item.id === String(created._id));
    return { record, ...sync };
  }

  async update(
    id: string,
    dto: UpdateLeaveApplicationDto,
    username = 'admin',
  ) {
    const app = await this.leaveModel.findById(id);
    if (!app) {
      throw new NotFoundException('Leave application not found');
    }

    if (dto.leaveType !== undefined) app.leaveType = dto.leaveType;
    if (dto.status !== undefined) app.status = dto.status;
    if (dto.markFromDate !== undefined) app.markFromDate = dto.markFromDate;
    if (dto.markToDate !== undefined) app.markToDate = dto.markToDate;
    if (dto.destination !== undefined) app.destination = dto.destination.trim();
    if (dto.additionalDetails !== undefined) {
      app.additionalDetails = dto.additionalDetails.trim();
    }
    if (dto.approvals !== undefined) {
      app.approvals = {
        sewaAuthority:
          dto.approvals.sewaAuthority ?? app.approvals?.sewaAuthority ?? false,
        ashramInCharge:
          dto.approvals.ashramInCharge ??
          app.approvals?.ashramInCharge ??
          false,
        vicePresident:
          dto.approvals.vicePresident ?? app.approvals?.vicePresident ?? false,
        templePresident:
          dto.approvals.templePresident ??
          app.approvals?.templePresident ??
          false,
      };
    }

    if (app.markFromDate > app.markToDate) {
      throw new BadRequestException(
        'markToDate must be on or after markFromDate.',
      );
    }

    await app.save();
    const sync = await this.syncAttendanceForLeave(app, username);
    return { updated: true, ...sync };
  }

  async remove(id: string) {
    const app = await this.leaveModel.findById(id);
    if (!app) {
      throw new NotFoundException('Leave application not found');
    }
    const delAtt = await this.dailyModel.deleteMany({
      leaveApplicationId: app._id,
    });
    await this.leaveModel.deleteOne({ _id: app._id });
    return {
      deleted: true,
      revertedAttendanceCount: delAtt.deletedCount ?? 0,
    };
  }

  async getPolicyReport(params?: { windowDays?: number; thresholdDays?: number }) {
    const windowDays = Math.min(Math.max(params?.windowDays ?? 30, 7), 365);
    const thresholdDays = Math.min(Math.max(params?.thresholdDays ?? 5, 1), 180);

    const [devotees, latest] = await Promise.all([
      this.devoteeModel.find().sort({ name: 1 }).lean(),
      this.dailyModel.findOne().sort({ date: -1 }).select('date').lean(),
    ]);

    const anchorDate = latest?.date ?? null;
    const records = anchorDate
      ? await this.dailyModel
          .find({
            date: {
              $gte: shiftDateStr(anchorDate, -(windowDays - 1)),
              $lte: anchorDate,
            },
          })
          .lean()
      : [];

    return computeLeavePolicyReport({
      devotees,
      dailyRecords: records,
      anchorDate,
      windowDays,
      thresholdDays,
    });
  }
}
