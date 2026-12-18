import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PROGRAM_KEYS,
  statusToScore,
} from '../common/attendance.constants';
import {
  DailyAttendance,
  DailyAttendanceDocument,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeDocument } from '../schemas/devotee.schema';
import {
  HistoricalWeek,
  HistoricalWeekDocument,
} from '../schemas/historical-week.schema';
import { SaveDailyAttendanceDto } from './attendance.dto';
import { averageNumbers, buildDashboardPayload } from './dashboard.helper';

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
    const [devotees, records] = await Promise.all([
      this.devoteeModel.find(devFilter).sort({ serialNumber: 1, name: 1 }).lean(),
      this.dailyModel.find({ date }).lean(),
    ]);

    const recordMap = new Map(
      records.map((r) => [String(r.devoteeId), r]),
    );

    const rows = devotees.map((d) => {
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
      let unmarked = 0;
      for (const r of rows) {
        const val = r.programs[key];
        if (val === 'P') P += 1;
        else if (val === 'L') L += 1;
        else if (val === 'A') A += 1;
        else unmarked += 1;
      }
      const avgScore = averageNumbers(
        rows.map((r) => statusToScore(r.programs[key])),
      );
      return { key, P, L, A, unmarked, avgScore };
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

  async saveDailyAttendance(dto: SaveDailyAttendanceDto, username = 'admin') {
    const ops: any[] = [];

    for (const entry of dto.entries) {
      const devObjId = new Types.ObjectId(entry.devoteeId);
      const programs = {
        mangalaArti: entry.programs?.mangalaArti ?? null,
        japa: entry.programs?.japa ?? null,
        guruPuja: entry.programs?.guruPuja ?? null,
        sbClass: entry.programs?.sbClass ?? null,
      };
      const remarks = entry.remarks?.trim() ?? '';

      const allEmpty =
        PROGRAM_KEYS.every((k) => programs[k] === null) && remarks === '';

      if (allEmpty) {
        ops.push({
          deleteOne: {
            filter: { date: dto.date, devoteeId: devObjId },
          },
        });
      } else {
        ops.push({
          updateOne: {
            filter: { date: dto.date, devoteeId: devObjId },
            update: {
              $set: {
                programs,
                remarks,
                markedBy: username,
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

    return this.getDailySheet(dto.date);
  }

  async getDailyRange(params: {
    from?: string;
    to?: string;
    devoteeId?: string;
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

    return records.map((r: any) => {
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
      this.devoteeModel.find().sort({ serialNumber: 1, name: 1 }).lean(),
      this.dailyModel.find(dailyFilter).lean(),
      includeHistorical
        ? this.historicalModel.find(histFilter).lean()
        : Promise.resolve([]),
    ]);

    return buildDashboardPayload({
      devotees,
      dailyRecords,
      historicalWeeks,
    });
  }
}
