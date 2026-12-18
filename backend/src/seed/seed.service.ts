import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { NullableAttendanceStatus } from '../common/attendance.constants';
import {
  DailyAttendance,
  DailyAttendanceDocument,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeDocument } from '../schemas/devotee.schema';
import { HistoricalWeek, HistoricalWeekDocument } from '../schemas/historical-week.schema';
import { APR_JUN_2026, CANONICAL_DEVOTEES, MonthSeedBlock } from './apr-jun-2026';
import { JUL_OCT_2026 } from './jul-oct-2026';
import { NOV_2026 } from './nov-2026';

export const ALL_APR_OCT_2026: MonthSeedBlock[] = [
  ...APR_JUN_2026,
  ...JUL_OCT_2026,
];

export const ALL_APR_NOV_2026: MonthSeedBlock[] = [
  ...ALL_APR_OCT_2026,
  NOV_2026,
];

function charToStatus(ch: string): NullableAttendanceStatus {
  if (ch === 'P' || ch === 'L' || ch === 'A') return ch;
  return null;
}

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(Devotee.name)
    private readonly devoteeModel: Model<DevoteeDocument>,
    @InjectModel(DailyAttendance.name)
    private readonly dailyModel: Model<DailyAttendanceDocument>,
    @InjectModel(HistoricalWeek.name)
    private readonly historicalModel: Model<HistoricalWeekDocument>,
  ) {}

  async autoSeedIfEmpty() {
    const [devCount, dailyCount] = await Promise.all([
      this.devoteeModel.countDocuments(),
      this.dailyModel.countDocuments(),
    ]);
    if (devCount === 0 && dailyCount === 0) {
      return this.seedAprToNov2026();
    }

    const novCount = await this.dailyModel.countDocuments({
      date: /^2026-11-/,
    });
    if (novCount === 0) {
      this.logger.log('November 2026 records missing; auto-seeding November 2026.');
      return this.seedNov2026();
    }

    this.logger.log(
      `Database already populated (${devCount} devotees, ${dailyCount} daily records); skipping auto-seed.`,
    );
    return null;
  }

  seedAprToOct2026() {
    return this.seedBlocks(ALL_APR_OCT_2026, 'seed-apr-oct-2026', true);
  }

  seedNov2026() {
    return this.seedBlocks([NOV_2026], 'seed-nov-2026', false);
  }

  seedAprToNov2026() {
    return this.seedBlocks(ALL_APR_NOV_2026, 'seed-apr-nov-2026', true);
  }

  private async seedBlocks(
    blocks: MonthSeedBlock[],
    markedBy: string,
    clearHistorical: boolean,
  ) {
    let devoteesCreated = 0;
    const devoteeIdByName = new Map<string, any>();

    for (const d of CANONICAL_DEVOTEES) {
      const existing = await this.devoteeModel.findOne({ name: d.name });
      if (existing) {
        devoteeIdByName.set(d.name, existing._id);
      } else {
        const created = await this.devoteeModel.create({
          name: d.name,
          serialNumber: d.serialNumber,
          isActive: d.isActive,
          notes: d.isActive ? '' : 'No attendance recorded Apr-Nov 2026',
        });
        devoteeIdByName.set(d.name, created._id);
        devoteesCreated += 1;
      }
    }

    // Clear legacy weekly-summary documents if any, since full daily records are seeded
    if (clearHistorical) {
      await this.historicalModel.deleteMany({});
    }

    const ops: any[] = [];
    for (const block of blocks) {
      const ym = `${block.year}-${String(block.month).padStart(2, '0')}`;
      for (const dev of block.devotees) {
        const devoteeId = devoteeIdByName.get(dev.name);
        if (!devoteeId) {
          throw new Error(`Unknown canonical devotee in seed: ${dev.name}`);
        }
        const cleaned = dev.progs.map((p) => p.replace(/\s+/g, ''));
        for (const s of cleaned) {
          if (s.length !== block.days) {
            throw new Error(
              `Length mismatch for ${dev.name} in ${ym}: expected ${block.days}, got ${s.length}`,
            );
          }
        }

        for (let day = 1; day <= block.days; day++) {
          const idx = day - 1;
          const mangalaArti = charToStatus(cleaned[0][idx]);
          const japa = charToStatus(cleaned[1][idx]);
          const guruPuja = charToStatus(cleaned[2][idx]);
          const sbClass = charToStatus(cleaned[3][idx]);

          if (!mangalaArti && !japa && !guruPuja && !sbClass) {
            continue;
          }

          const date = `${ym}-${String(day).padStart(2, '0')}`;
          ops.push({
            updateOne: {
              filter: { date, devoteeId },
              update: {
                $set: {
                  programs: { mangalaArti, japa, guruPuja, sbClass },
                  remarks: '',
                  markedBy,
                },
              },
              upsert: true,
            },
          });
        }
      }
    }

    let dailyUpserted = 0;
    const chunkSize = 1000;
    for (let i = 0; i < ops.length; i += chunkSize) {
      const chunk = ops.slice(i, i + chunkSize);
      const res = await this.dailyModel.bulkWrite(chunk, { ordered: false });
      dailyUpserted += res.upsertedCount + res.modifiedCount;
    }

    this.logger.log(
      `Seeded (${markedBy}): ${devoteesCreated} devotees created, ${ops.length} daily records processed.`,
    );
    return {
      devoteesTotal: CANONICAL_DEVOTEES.length,
      devoteesCreated,
      dailyRecordsProcessed: ops.length,
      dailyUpserted,
    };
  }
}
