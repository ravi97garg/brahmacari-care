import { Model } from 'mongoose';
import { DailyAttendanceDocument } from '../schemas/daily-attendance.schema';
import { PROGRAM_KEYS, statusToScore } from './attendance.constants';

export interface RecentAttendanceLite {
  devoteeId: any;
  date: string;
  programs?: Record<string, any>;
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

export async function fetchRecentMonthWindow(
  dailyModel: Model<DailyAttendanceDocument>,
  anchorDate?: string,
) {
  let windowEnd = anchorDate;

  if (!windowEnd) {
    const latest = await dailyModel
      .findOne()
      .sort({ date: -1 })
      .select('date')
      .lean();
    windowEnd = latest?.date;
  }

  if (!windowEnd) {
    return {
      windowStart: null,
      windowEnd: null,
      records: [] as RecentAttendanceLite[],
    };
  }

  let windowStart = shiftDateStr(windowEnd, -29);
  let records = await dailyModel
    .find({ date: { $gte: windowStart, $lte: windowEnd } })
    .select('devoteeId date programs')
    .lean();

  if (records.length === 0 && anchorDate) {
    const latestBefore = await dailyModel
      .findOne({ date: { $lte: anchorDate } })
      .sort({ date: -1 })
      .select('date')
      .lean();
    if (latestBefore?.date) {
      windowEnd = latestBefore.date;
      windowStart = shiftDateStr(windowEnd, -29);
      records = await dailyModel
        .find({ date: { $gte: windowStart, $lte: windowEnd } })
        .select('devoteeId date programs')
        .lean();
    }
  }

  return { windowStart, windowEnd, records };
}

export function sortDevoteesByRecentScore<
  T extends { _id: any; name: string; isActive: boolean },
>(
  devotees: T[],
  recentRecords: RecentAttendanceLite[],
): (T & { recentScore: number | null; recentDays: number })[] {
  const stats = new Map<
    string,
    { totalPoints: number; markedPrograms: number; days: Set<string> }
  >();

  for (const rec of recentRecords) {
    const id = String(rec.devoteeId);
    let agg = stats.get(id);
    if (!agg) {
      agg = { totalPoints: 0, markedPrograms: 0, days: new Set<string>() };
      stats.set(id, agg);
    }

    let dayHasMark = false;
    for (const key of PROGRAM_KEYS) {
      const score = statusToScore(rec.programs?.[key] ?? null);
      if (score != null) {
        agg.totalPoints += score;
        agg.markedPrograms += 1;
        dayHasMark = true;
      }
    }
    if (dayHasMark) {
      agg.days.add(rec.date);
    }
  }

  const enriched = devotees.map((d) => {
    const agg = stats.get(String(d._id));
    const recentPoints = agg?.totalPoints ?? 0;
    const recentScore =
      agg && agg.markedPrograms > 0
        ? Math.round((agg.totalPoints / agg.markedPrograms) * 10) / 10
        : null;
    const recentDays = agg?.days.size ?? 0;
    return {
      ...d,
      recentScore,
      recentDays,
      _recentPoints: recentPoints,
    };
  });

  enriched.sort((a, b) => {
    if (b._recentPoints !== a._recentPoints) {
      return b._recentPoints - a._recentPoints;
    }
    const bScore = b.recentScore ?? -1;
    const aScore = a.recentScore ?? -1;
    if (bScore !== aScore) {
      return bScore - aScore;
    }
    if (Number(b.isActive) !== Number(a.isActive)) {
      return Number(b.isActive) - Number(a.isActive);
    }
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });

  return enriched.map(({ _recentPoints, ...rest }) => rest) as (T & {
    recentScore: number | null;
    recentDays: number;
  })[];
}
