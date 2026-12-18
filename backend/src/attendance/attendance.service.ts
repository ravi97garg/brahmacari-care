import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  DashboardStatusFilter,
  PROGRAM_KEYS,
  statusToScore,
} from '../common/attendance.constants';
import {
  fetchRecentMonthWindow,
  sortDevoteesByRecentScore,
} from '../common/recent-score.helper';
import {
  DailyAttendance,
  DailyAttendanceDocument,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeDocument } from '../schemas/devotee.schema';
import {
  HistoricalWeek,
  HistoricalWeekDocument,
} from '../schemas/historical-week.schema';
import {
  MONTH_REGEX,
  ProgramStatusesDto,
  SaveDailyAttendanceDto,
  SaveMonthlyDevoteeDto,
} from './attendance.dto';
import { averageNumbers, buildDashboardPayload } from './dashboard.helper';
import {
  normalizeName,
  parseAttendanceWorkbook,
} from './excel-import.helper';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectModel(Devotee.name)
    private readonly devoteeModel: Model<DevoteeDocument>,
    @InjectModel(DailyAttendance.name)
    private readonly dailyModel: Model<DailyAttendanceDocument>,
    @InjectModel(HistoricalWeek.name)
    private readonly historicalModel: Model<HistoricalWeekDocument>,
  ) {}

  async getDailySheet(date: string, includeInactive = false) {
    const devFilter = includeInactive ? {} : { isActive: true };
    const [devotees, records, recentWindow] = await Promise.all([
      this.devoteeModel.find(devFilter).sort({ name: 1 }).lean(),
      this.dailyModel.find({ date }).lean(),
      fetchRecentMonthWindow(this.dailyModel, date),
    ]);

    const sortedDevotees = sortDevoteesByRecentScore(
      devotees,
      recentWindow.records,
    );

    const recordMap = new Map(
      records.map((r) => [String(r.devoteeId), r]),
    );

    const rows = sortedDevotees.map((d) => {
      const rec = recordMap.get(String(d._id));
      const programs = {
        mangalaArti: rec?.programs?.mangalaArti ?? null,
        japa: rec?.programs?.japa ?? null,
        guruPuja: rec?.programs?.guruPuja ?? null,
        sbClass: rec?.programs?.sbClass ?? null,
      };
      const dayScores = PROGRAM_KEYS.map((k) => statusToScore(programs[k]));
      return {
        devoteeId: String(d._id),
        name: d.name,
        serialNumber: d.serialNumber,
        isActive: d.isActive,
        recentScore: d.recentScore,
        recentDays: d.recentDays,
        programs,
        dayScore: averageNumbers(dayScores),
        remarks: rec?.remarks ?? '',
        markedBy: rec?.markedBy ?? '',
      };
    });

    const programStats = PROGRAM_KEYS.map((key) => {
      let P = 0;
      let L = 0;
      let A = 0;
      let O = 0;
      let X = 0;
      let unmarked = 0;
      for (const r of rows) {
        const val = r.programs[key];
        if (val === 'P') P += 1;
        else if (val === 'L') L += 1;
        else if (val === 'A') A += 1;
        else if (val === 'O') O += 1;
        else if (val === 'X') X += 1;
        else unmarked += 1;
      }
      const avgScore = averageNumbers(
        rows.map((r) => statusToScore(r.programs[key])),
      );
      return { key, P, L, A, O, X, unmarked, avgScore };
    });

    const overallDayAvg = averageNumbers(rows.map((r) => r.dayScore));
    const markedCount = rows.filter((r) =>
      PROGRAM_KEYS.some((k) => r.programs[k] !== null),
    ).length;

    return {
      date,
      rows,
      summary: {
        totalDevotees: rows.length,
        markedCount,
        overallDayAvg,
        programStats,
      },
    };
  }

  private buildAttendanceBulkOps(
    items: {
      date: string;
      devoteeId: Types.ObjectId;
      programs?: ProgramStatusesDto;
      remarks?: string;
    }[],
    username: string,
  ) {
    return items.map((item) => {
      const programs = {
        mangalaArti: item.programs?.mangalaArti ?? null,
        japa: item.programs?.japa ?? null,
        guruPuja: item.programs?.guruPuja ?? null,
        sbClass: item.programs?.sbClass ?? null,
      };
      const remarks = item.remarks?.trim() ?? '';
      const allEmpty =
        PROGRAM_KEYS.every((k) => programs[k] === null) && remarks === '';

      if (allEmpty) {
        return {
          deleteOne: {
            filter: { date: item.date, devoteeId: item.devoteeId },
          },
        };
      }

      return {
        updateOne: {
          filter: { date: item.date, devoteeId: item.devoteeId },
          update: {
            $set: {
              programs,
              remarks,
              markedBy: username,
            },
          },
          upsert: true,
        },
      };
    });
  }

  async saveDailyAttendance(dto: SaveDailyAttendanceDto, username = 'admin') {
    const ops = this.buildAttendanceBulkOps(
      dto.entries.map((entry) => ({
        date: dto.date,
        devoteeId: new Types.ObjectId(entry.devoteeId),
        programs: entry.programs,
        remarks: entry.remarks,
      })),
      username,
    );

    if (ops.length > 0) {
      await this.dailyModel.bulkWrite(ops);
    }

    return this.getDailySheet(dto.date);
  }

  async getMonthlyDevoteeSheet(devoteeId: string, month: string) {
    if (!devoteeId || !Types.ObjectId.isValid(devoteeId)) {
      throw new BadRequestException('Valid devoteeId is required');
    }
    if (!month || !MONTH_REGEX.test(month)) {
      throw new BadRequestException('month must be in YYYY-MM format');
    }

    const devObjId = new Types.ObjectId(devoteeId);
    const [devotee, records] = await Promise.all([
      this.devoteeModel.findById(devObjId).lean(),
      this.dailyModel
        .find({ devoteeId: devObjId, date: { $regex: `^${month}-` } })
        .lean(),
    ]);

    if (!devotee) {
      throw new NotFoundException('Devotee not found');
    }

    const [year, mon] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    const recordByDate = new Map(records.map((r) => [r.date, r]));
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const rows = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const date = `${month}-${String(day).padStart(2, '0')}`;
      const weekday = weekdays[new Date(Date.UTC(year, mon - 1, day)).getUTCDay()];
      const rec = recordByDate.get(date);
      const programs = {
        mangalaArti: rec?.programs?.mangalaArti ?? null,
        japa: rec?.programs?.japa ?? null,
        guruPuja: rec?.programs?.guruPuja ?? null,
        sbClass: rec?.programs?.sbClass ?? null,
      };
      const dayScores = PROGRAM_KEYS.map((k) => statusToScore(programs[k]));
      return {
        day,
        date,
        weekday,
        programs,
        dayScore: averageNumbers(dayScores),
        remarks: rec?.remarks ?? '',
        markedBy: rec?.markedBy ?? '',
      };
    });

    const programAvgs = PROGRAM_KEYS.map((k) =>
      averageNumbers(rows.map((r) => statusToScore(r.programs[k]))),
    );
    const markedDaysCount = rows.filter(
      (r) => PROGRAM_KEYS.some((k) => r.programs[k] !== null) || r.remarks !== '',
    ).length;

    return {
      devotee: {
        id: String(devotee._id),
        name: devotee.name,
        serialNumber: devotee.serialNumber,
        isActive: devotee.isActive,
      },
      month,
      daysInMonth,
      rows,
      summary: {
        markedDaysCount,
        programAvgs,
        overallAvg: averageNumbers(programAvgs),
      },
    };
  }

  async saveMonthlyDevoteeAttendance(
    dto: SaveMonthlyDevoteeDto,
    username = 'admin',
  ) {
    const devObjId = new Types.ObjectId(dto.devoteeId);
    const exists = await this.devoteeModel.exists({ _id: devObjId });
    if (!exists) {
      throw new NotFoundException('Devotee not found');
    }

    for (const entry of dto.entries) {
      if (!entry.date.startsWith(`${dto.month}-`)) {
        throw new BadRequestException(
          `Entry date ${entry.date} does not belong to ${dto.month}`,
        );
      }
    }

    const ops = this.buildAttendanceBulkOps(
      dto.entries.map((entry) => ({
        date: entry.date,
        devoteeId: devObjId,
        programs: entry.programs,
        remarks: entry.remarks,
      })),
      username,
    );

    if (ops.length > 0) {
      await this.dailyModel.bulkWrite(ops);
    }

    return this.getMonthlyDevoteeSheet(dto.devoteeId, dto.month);
  }

  async getDailyRange(params: {
    from?: string;
    to?: string;
    devoteeId?: string;
    status?: string;
  }) {
    const filter: Record<string, any> = {};
    if (params.from || params.to) {
      filter.date = {};
      if (params.from) filter.date.$gte = params.from;
      if (params.to) filter.date.$lte = params.to;
    }
    if (params.devoteeId) {
      filter.devoteeId = new Types.ObjectId(params.devoteeId);
    }

    const records = await this.dailyModel
      .find(filter)
      .sort({ date: -1 })
      .populate('devoteeId', 'name serialNumber')
      .lean();

    const status = params.status?.trim();
    const filteredRecords = status
      ? records.filter((r: any) => {
          const vals = PROGRAM_KEYS.map((k) => r.programs?.[k] ?? null);
          if (status === 'in_temple') {
            return vals.some((v) => v === 'P' || v === 'L' || v === 'A');
          }
          return vals.some((v) => v === status);
        })
      : records;

    return filteredRecords.map((r: any) => {
      const scores = PROGRAM_KEYS.map((k) =>
        statusToScore(r.programs?.[k] ?? null),
      );
      return {
        id: String(r._id),
        date: r.date,
        devoteeId: String(r.devoteeId?._id ?? r.devoteeId),
        devoteeName: r.devoteeId?.name ?? 'Unknown',
        programs: r.programs,
        dayScore: averageNumbers(scores),
        remarks: r.remarks ?? '',
        markedBy: r.markedBy ?? '',
      };
    });
  }

  async getMarkedDates(monthKey?: string) {
    const match: Record<string, any> = {};
    if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
      match.date = { $regex: `^${monthKey}-` };
    }
    const dates = await this.dailyModel.distinct('date', match);
    return dates.sort().reverse();
  }

  async getDashboard(params: {
    fromMonth?: string;
    toMonth?: string;
    includeHistorical?: boolean;
    statusFilter?: DashboardStatusFilter;
  }) {
    const includeHistorical = params.includeHistorical !== false;

    const dailyFilter: Record<string, any> = {};
    if (params.fromMonth || params.toMonth) {
      dailyFilter.date = {};
      if (params.fromMonth) dailyFilter.date.$gte = `${params.fromMonth}-01`;
      if (params.toMonth) dailyFilter.date.$lte = `${params.toMonth}-31`;
    }

    const histFilter: Record<string, any> = {};
    if (params.fromMonth || params.toMonth) {
      histFilter.monthKey = {};
      if (params.fromMonth) histFilter.monthKey.$gte = params.fromMonth;
      if (params.toMonth) histFilter.monthKey.$lte = params.toMonth;
    }

    const [devotees, dailyRecords, historicalWeeks] = await Promise.all([
      this.devoteeModel
        .find()
        .collation({ locale: 'en', strength: 2 })
        .sort({ name: 1, serialNumber: 1 })
        .lean(),
      this.dailyModel.find(dailyFilter).lean(),
      includeHistorical
        ? this.historicalModel.find(histFilter).lean()
        : Promise.resolve([]),
    ]);

    return buildDashboardPayload({
      devotees,
      dailyRecords,
      historicalWeeks,
      statusFilter: params.statusFilter ?? 'all',
    });
  }

  async importExcel(params: {
    buffer: Buffer;
    month?: string;
    sheetName?: string;
    dryRun?: boolean;
    createMissingDevotees?: boolean;
    replaceMonth?: boolean;
    username?: string;
  }) {
    if (!params.buffer || params.buffer.length === 0) {
      throw new BadRequestException('Uploaded Excel file is empty.');
    }

    let parsed;
    try {
      parsed = parseAttendanceWorkbook(params.buffer, {
        sheetName: params.sheetName?.trim() || undefined,
        month: params.month?.trim() || undefined,
      });
    } catch (err: any) {
      throw new BadRequestException(
        err?.message || 'Could not parse the uploaded Excel file.',
      );
    }

    const existingDevotees = await this.devoteeModel
      .find()
      .sort({ serialNumber: 1, name: 1 })
      .lean();

    const devoteeByNorm = new Map<string, any>(
      existingDevotees.map((d) => [normalizeName(d.name), d]),
    );
    let maxSerial = existingDevotees.reduce(
      (max, d) => Math.max(max, d.serialNumber ?? 0),
      0,
    );

    const unmatchedNames: string[] = [];
    let matchedDevoteesCount = 0;

    const devoteePreviews = parsed.devotees.map((dev) => {
      const matched = devoteeByNorm.get(dev.normalizedName);
      if (matched) {
        matchedDevoteesCount += 1;
      } else {
        unmatchedNames.push(dev.name);
      }

      return {
        serialNumber: matched?.serialNumber ?? dev.serialNumber ?? null,
        name: dev.name,
        matched: Boolean(matched),
        devoteeId: matched ? String(matched._id) : null,
        markedDaysCount: dev.markedDaysCount,
        programAvgs: dev.programAvgs,
        overallAvg: dev.overallAvg,
      };
    });

    const willInclude = (devName: string) =>
      devoteeByNorm.has(normalizeName(devName)) ||
      Boolean(params.createMissingDevotees);

    const totalDailyRecords = parsed.devotees.reduce(
      (sum, dev) => (willInclude(dev.name) ? sum + dev.days.size : sum),
      0,
    );

    if (params.dryRun) {
      return {
        dryRun: true,
        sheetName: parsed.sheetName,
        availableSheets: parsed.availableSheets,
        month: parsed.month,
        daysInMonth: parsed.daysInMonth,
        daysDetected: parsed.dayColumns.length,
        totalDevoteesInSheet: parsed.devotees.length,
        matchedDevoteesCount,
        unmatchedNames,
        totalDailyRecords,
        warnings: parsed.warnings,
        devoteePreviews,
        devoteesCreated: 0,
        dailyRecordsProcessed: 0,
        dailyUpserted: 0,
        deletedExistingCount: 0,
      };
    }

    let devoteesCreated = 0;
    if (params.createMissingDevotees && unmatchedNames.length > 0) {
      for (const dev of parsed.devotees) {
        if (devoteeByNorm.has(dev.normalizedName)) continue;
        maxSerial += 1;
        const created = await this.devoteeModel.create({
          name: dev.name,
          serialNumber: maxSerial,
          isActive: true,
          notes: `Added via Excel import (${parsed.month})`,
        });
        devoteeByNorm.set(dev.normalizedName, created.toObject());
        devoteesCreated += 1;
      }
    }

    let deletedExistingCount = 0;
    if (params.replaceMonth) {
      const delRes = await this.dailyModel.deleteMany({
        date: { $regex: `^${parsed.month}-` },
      });
      deletedExistingCount = delRes.deletedCount ?? 0;
    }

    const ops: any[] = [];
    for (const dev of parsed.devotees) {
      const targetDev = devoteeByNorm.get(dev.normalizedName);
      if (!targetDev) continue;

      for (const [day, programs] of dev.days.entries()) {
        const date = `${parsed.month}-${String(day).padStart(2, '0')}`;
        ops.push({
          updateOne: {
            filter: { date, devoteeId: targetDev._id },
            update: {
              $set: {
                programs,
                remarks: '',
                markedBy: params.username || 'excel-import',
              },
            },
            upsert: true,
          },
        });
      }
    }

    let dailyUpserted = 0;
    const chunkSize = 1000;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const chunk = ops.slice(i, i + chunkSize);
      const res = await this.dailyModel.bulkWrite(chunk, { ordered: false });
      dailyUpserted += res.upsertedCount + res.modifiedCount;
    }

    return {
      dryRun: false,
      sheetName: parsed.sheetName,
      availableSheets: parsed.availableSheets,
      month: parsed.month,
      daysInMonth: parsed.daysInMonth,
      daysDetected: parsed.dayColumns.length,
      totalDevoteesInSheet: parsed.devotees.length,
      matchedDevoteesCount,
      unmatchedNames,
      totalDailyRecords: ops.length,
      warnings: parsed.warnings,
      devoteePreviews,
      devoteesCreated,
      dailyRecordsProcessed: ops.length,
      dailyUpserted,
      deletedExistingCount,
    };
  }
}
