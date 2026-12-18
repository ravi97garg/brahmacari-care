import {
  AttendanceStatus,
  DashboardStatusFilter,
  getWeekBucket,
  PROGRAM_KEYS,
  PROGRAM_LABELS,
  SHORT_MONTHS,
  statusToScore,
} from '../common/attendance.constants';
import {
  buildDailyHighlights,
  computeLeavePolicyReport,
  DailyHighlight,
  LeavePolicyReport,
} from './highlights.helper';

export interface DevoteeLean {
  _id: any;
  name: string;
  serialNumber: number;
  isActive: boolean;
  notes?: string;
  exemptFromOutPolicy?: boolean;
}

export interface DailyAttendanceLean {
  date: string;
  devoteeId: any;
  programs?: {
    mangalaArti?: AttendanceStatus | null;
    japa?: AttendanceStatus | null;
    guruPuja?: AttendanceStatus | null;
    sbClass?: AttendanceStatus | null;
  };
  remarks?: string;
}

export interface HistoricalWeekLean {
  year: number;
  month: number;
  monthKey: string;
  monthLabel: string;
  weekNumber: number;
  weekLabel: string;
  weekOrder: number;
  devoteeId: any;
  scores: (number | null)[];
}

export interface DashboardMonth {
  key: string;
  label: string;
  shortLabel: string;
}

export interface DashboardWeek {
  label: string;
  weekOrder: number;
  monthIndex: number;
  monthKey: string;
  source: 'daily' | 'historical' | 'mixed';
}

export interface StatusCounts {
  P: number;
  L: number;
  A: number;
  O: number;
  X: number;
}

export interface DashboardDevoteeRow {
  id: string;
  name: string;
  serialNumber: number;
  isActive: boolean;
  exemptFromOutPolicy: boolean;
  v: ((number | null)[] | null)[];
  overallAvg: number | null;
  programAvgs: (number | null)[];
  recordedWeeksCount: number;
  dailyDaysCount: number;
  statusCounts: StatusCounts;
}

export interface DashboardPayload {
  months: DashboardMonth[];
  weeks: DashboardWeek[];
  progs: string[];
  progKeys: string[];
  statusFilter: DashboardStatusFilter;
  devs: DashboardDevoteeRow[];
  highlights: DailyHighlight[];
  leavePolicy: LeavePolicyReport;
  summary: {
    groupAvg: number | null;
    totalDevotees: number;
    trackedDevotees: number;
    above90Count: number;
    between75And89Count: number;
    below75Count: number;
    missingCount: number;
    latestDateMarked: string | null;
    totalDailyRecords: number;
    statusCounts: StatusCounts;
  };
}

export function averageNumbers(values: (number | null | undefined)[]): number | null {
  const valid = values.filter((v): v is number => v != null && !Number.isNaN(v));
  if (!valid.length) return null;
  const mean = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  return Math.round(mean * 10) / 10;
}

export function buildDashboardPayload(params: {
  devotees: DevoteeLean[];
  dailyRecords: DailyAttendanceLean[];
  historicalWeeks: HistoricalWeekLean[];
  statusFilter?: DashboardStatusFilter;
}): DashboardPayload {
  const { devotees, dailyRecords, historicalWeeks } = params;
  const statusFilter: DashboardStatusFilter = params.statusFilter ?? 'all';

  // Map: weekOrder -> metadata
  const weekMetaMap = new Map<
    number,
    {
      weekOrder: number;
      monthKey: string;
      monthLabel: string;
      shortMonth: string;
      weekLabel: string;
      hasDaily: boolean;
      hasHistorical: boolean;
    }
  >();

  // Map: devoteeId -> Map<weekOrder, { sums: number[], counts: number[] }>
  const dailyAgg = new Map<
    string,
    Map<number, { sums: number[]; counts: number[] }>
  >();
  const dailyDaysPerDevotee = new Map<string, Set<string>>();

  let latestDateMarked: string | null = null;
  let totalDailyRecords = 0;
  const devStatusCounts = new Map<string, StatusCounts>();
  const globalStatusCounts: StatusCounts = { P: 0, L: 0, A: 0, O: 0, X: 0 };

  for (const rec of dailyRecords) {
    const devId = String(rec.devoteeId);
    const progs = rec.programs ?? {};

    let hasAnyRawMark = false;
    if (!devStatusCounts.has(devId)) {
      devStatusCounts.set(devId, { P: 0, L: 0, A: 0, O: 0, X: 0 });
    }
    const devCounts = devStatusCounts.get(devId)!;
    for (const k of PROGRAM_KEYS) {
      const st = progs[k] ?? null;
      if (st && st in devCounts) {
        devCounts[st] += 1;
        globalStatusCounts[st] += 1;
        hasAnyRawMark = true;
      }
    }

    if (hasAnyRawMark) {
      totalDailyRecords += 1;
      if (!latestDateMarked || rec.date > latestDateMarked) {
        latestDateMarked = rec.date;
      }
    }

    const scores = PROGRAM_KEYS.map((k) => statusToScore(progs[k], statusFilter));
    if (scores.every((s) => s === null)) {
      continue;
    }

    if (!dailyDaysPerDevotee.has(devId)) {
      dailyDaysPerDevotee.set(devId, new Set());
    }
    dailyDaysPerDevotee.get(devId)!.add(rec.date);

    const bucket = getWeekBucket(rec.date);
    const existingMeta = weekMetaMap.get(bucket.weekOrder);
    if (existingMeta) {
      existingMeta.hasDaily = true;
    } else {
      weekMetaMap.set(bucket.weekOrder, {
        weekOrder: bucket.weekOrder,
        monthKey: bucket.monthKey,
        monthLabel: bucket.monthLabel,
        shortMonth: SHORT_MONTHS[bucket.month - 1] ?? bucket.monthKey,
        weekLabel: bucket.weekLabel,
        hasDaily: true,
        hasHistorical: false,
      });
    }

    if (!dailyAgg.has(devId)) {
      dailyAgg.set(devId, new Map());
    }
    const devWeeks = dailyAgg.get(devId)!;
    if (!devWeeks.has(bucket.weekOrder)) {
      devWeeks.set(bucket.weekOrder, {
        sums: [0, 0, 0, 0],
        counts: [0, 0, 0, 0],
      });
    }
    const entry = devWeeks.get(bucket.weekOrder)!;
    scores.forEach((score, idx) => {
      if (score !== null) {
        entry.sums[idx] += score;
        entry.counts[idx] += 1;
      }
    });
  }

  // Historical map: devoteeId -> Map<weekOrder, (number|null)[]>
  const histAgg = new Map<string, Map<number, (number | null)[]>>();
  for (const hw of historicalWeeks) {
    const devId = String(hw.devoteeId);
    const existingMeta = weekMetaMap.get(hw.weekOrder);
    if (existingMeta) {
      existingMeta.hasHistorical = true;
    } else {
      weekMetaMap.set(hw.weekOrder, {
        weekOrder: hw.weekOrder,
        monthKey: hw.monthKey,
        monthLabel: hw.monthLabel,
        shortMonth: SHORT_MONTHS[hw.month - 1] ?? hw.monthKey,
        weekLabel: hw.weekLabel,
        hasDaily: false,
        hasHistorical: true,
      });
    }

    if (!histAgg.has(devId)) {
      histAgg.set(devId, new Map());
    }
    histAgg.get(devId)!.set(hw.weekOrder, hw.scores);
  }

  // Sort weeks chronologically
  const sortedMeta = Array.from(weekMetaMap.values()).sort(
    (a, b) => a.weekOrder - b.weekOrder,
  );

  // Build unique months in chronological order
  const months: DashboardMonth[] = [];
  const monthIndexMap = new Map<string, number>();
  for (const wm of sortedMeta) {
    if (!monthIndexMap.has(wm.monthKey)) {
      monthIndexMap.set(wm.monthKey, months.length);
      months.push({
        key: wm.monthKey,
        label: wm.monthLabel,
        shortLabel: wm.shortMonth,
      });
    }
  }

  const weeks: DashboardWeek[] = sortedMeta.map((wm) => ({
    label: wm.weekLabel,
    weekOrder: wm.weekOrder,
    monthIndex: monthIndexMap.get(wm.monthKey)!,
    monthKey: wm.monthKey,
    source:
      wm.hasDaily && wm.hasHistorical
        ? 'mixed'
        : wm.hasDaily
          ? 'daily'
          : 'historical',
  }));

  const devs: DashboardDevoteeRow[] = devotees.map((dev) => {
    const devId = String(dev._id);
    const devDailyWeeks = dailyAgg.get(devId);
    const devHistWeeks = histAgg.get(devId);

    const v: ((number | null)[] | null)[] = weeks.map((w) => {
      const dailyWeek = devDailyWeeks?.get(w.weekOrder);
      if (dailyWeek && dailyWeek.counts.some((c) => c > 0)) {
        return dailyWeek.sums.map((sum, idx) =>
          dailyWeek.counts[idx] > 0
            ? Math.round((sum / dailyWeek.counts[idx]) * 10) / 10
            : null,
        );
      }
      const histScores = devHistWeeks?.get(w.weekOrder);
      if (histScores && histScores.some((s) => s !== null)) {
        return histScores;
      }
      return null;
    });

    const allCells = v.flatMap((row) => row ?? []);
    const overallAvg = averageNumbers(allCells);
    const programAvgs = PROGRAM_KEYS.map((_, pIdx) =>
      averageNumbers(v.map((row) => (row ? row[pIdx] : null))),
    );

    return {
      id: devId,
      name: dev.name,
      serialNumber: dev.serialNumber,
      isActive: dev.isActive,
      exemptFromOutPolicy: Boolean(dev.exemptFromOutPolicy),
      v,
      overallAvg,
      programAvgs,
      recordedWeeksCount: v.filter((row) => row !== null).length,
      dailyDaysCount: dailyDaysPerDevotee.get(devId)?.size ?? 0,
      statusCounts: devStatusCounts.get(devId) ?? { P: 0, L: 0, A: 0, O: 0, X: 0 },
    };
  });

  const tracked = devs.filter((d) => d.overallAvg !== null);
  const groupAvg = averageNumbers(tracked.map((d) => d.overallAvg));

  const highlights = buildDailyHighlights({
    devotees,
    dailyRecords,
    latestDateMarked,
  });
  const leavePolicy = computeLeavePolicyReport({
    devotees,
    dailyRecords,
    anchorDate: latestDateMarked,
    windowDays: 30,
    thresholdDays: 5,
  });

  return {
    months,
    weeks,
    progs: PROGRAM_KEYS.map((k) => PROGRAM_LABELS[k]),
    progKeys: [...PROGRAM_KEYS],
    statusFilter,
    devs,
    highlights,
    leavePolicy,
    summary: {
      groupAvg,
      totalDevotees: devs.length,
      trackedDevotees: tracked.length,
      above90Count: tracked.filter((d) => (d.overallAvg ?? 0) >= 90).length,
      between75And89Count: tracked.filter(
        (d) => (d.overallAvg ?? 0) >= 75 && (d.overallAvg ?? 0) < 90,
      ).length,
      below75Count: tracked.filter((d) => (d.overallAvg ?? 0) < 75).length,
      missingCount: devs.length - tracked.length,
      latestDateMarked,
      totalDailyRecords,
      statusCounts: globalStatusCounts,
    },
  };
}
